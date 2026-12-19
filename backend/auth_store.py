import base64
import hashlib
import hmac
import json
import os
import secrets
import urllib.error
import urllib.parse
import urllib.request
from datetime import datetime, timezone
from pathlib import Path
from typing import Optional

BASE_DIR = Path(__file__).resolve().parent
ROOT_DIR = BASE_DIR.parent
IS_SERVERLESS = bool(os.environ.get("VERCEL") or os.environ.get("AWS_LAMBDA_FUNCTION_NAME"))
DATA_DIR = Path("/tmp/food-bachao-data") if IS_SERVERLESS else BASE_DIR
SEED_CONFIG_FILE = BASE_DIR / "auth_config.json"
CONFIG_FILE = DATA_DIR / "auth_config.json"
REPORTS_FILE = DATA_DIR / "saved_reports.json"


def _load_local_dotenv() -> None:
    env_path = ROOT_DIR / ".env"
    if not env_path.exists():
        return
    try:
        for raw_line in env_path.read_text(encoding="utf-8").splitlines():
            line = raw_line.strip()
            if not line or line.startswith("#") or "=" not in line:
                continue
            k, v = line.split("=", 1)
            k = k.strip()
            v = v.strip().strip('"').strip("'")
            if k and k not in os.environ:
                os.environ[k] = v
    except Exception:
        pass


_load_local_dotenv()

PROVIDER_MODELS = {
    "gemini": [
        "gemini-3.5-flash-lite",
        "gemini-3.8-flash",
        "gemini-flash-lite-latest",
    ],
    "groq": [
        "openai/gpt-oss-20b",
        "openai/gpt-oss-120b",
        "qwen/qwen3.8-27b",
    ],
    "openrouter": [
        "google/gemini-2.0-flash-exp:free",
        "meta-llama/llama-3.3-70b-instruct:free",
    ],
}


def _default_config() -> dict:
    admin_emails = [
        e.strip().lower()
        for e in os.environ.get("ADMIN_EMAILS", "").replace(",", " ").split()
        if "@" in e
    ]
    admin_pass = os.environ.get("ADMIN_PASSCODE", "").strip()
    return {
        "session_secret": os.environ.get("SESSION_SECRET") or secrets.token_hex(32),
        "admin_pass_hash": hash_password(admin_pass) if len(admin_pass) >= 6 else None,
        "admin_emails": admin_emails,
        "google_client_id": os.environ.get("GOOGLE_CLIENT_ID", "").strip(),
        "require_user_login": os.environ.get("REQUIRE_USER_LOGIN", "").lower() in ("1", "true", "yes"),
        "allow_guest_access": os.environ.get("ALLOW_GUEST_ACCESS", "true").lower() not in ("0", "false", "no"),
        "default_provider": os.environ.get("DEFAULT_PROVIDER", "gemini"),
        "default_model": os.environ.get("DEFAULT_MODEL", "gemini-3.5-flash-lite"),
        "api_keys": {
            "gemini": os.environ.get("GEMINI_API_KEY", "").strip(),
            "groq": os.environ.get("GROQ_API_KEY", "").strip(),
            "openrouter": os.environ.get("OPENROUTER_API_KEY", "").strip(),
        },
        "usage_log": [],
    }


def load_config() -> dict:
    base = _default_config()
    target = CONFIG_FILE if CONFIG_FILE.exists() else SEED_CONFIG_FILE
    if target.exists():
        try:
            saved = json.loads(target.read_text(encoding="utf-8"))
            merged = {**base, **saved}
            merged["session_secret"] = os.environ.get("SESSION_SECRET") or saved.get("session_secret") or base["session_secret"]
            merged["google_client_id"] = os.environ.get("GOOGLE_CLIENT_ID") or saved.get("google_client_id") or base["google_client_id"]
            merged["api_keys"] = {
                "gemini": os.environ.get("GEMINI_API_KEY") or (saved.get("api_keys") or {}).get("gemini") or base["api_keys"]["gemini"],
                "groq": os.environ.get("GROQ_API_KEY") or (saved.get("api_keys") or {}).get("groq") or base["api_keys"]["groq"],
                "openrouter": os.environ.get("OPENROUTER_API_KEY") or (saved.get("api_keys") or {}).get("openrouter") or base["api_keys"]["openrouter"],
            }
            merged["admin_emails"] = base["admin_emails"] or [
                str(e).strip().lower()
                for e in (saved.get("admin_emails") or [])
                if str(e).strip()
            ]
            merged["usage_log"] = (saved.get("usage_log") or [])[:100]
            return merged
        except Exception:
            pass
    save_config(base)
    return base


def save_config(cfg: dict) -> None:
    try:
        DATA_DIR.mkdir(parents=True, exist_ok=True)
        CONFIG_FILE.write_text(json.dumps(cfg, indent=2), encoding="utf-8")
    except Exception:
        pass


def hash_password(password: str) -> str:
    salt = secrets.token_hex(16)
    derived = hashlib.scrypt(
        password.encode("utf-8"),
        salt=salt.encode("utf-8"),
        n=16384,
        r=8,
        p=1,
        dklen=64,
    ).hex()
    return f"{salt}:{derived}"


def verify_password(password: str, stored_hash: Optional[str]) -> bool:
    if not stored_hash or ":" not in stored_hash:
        return False
    try:
        salt, key_hex = stored_hash.split(":", 1)
        derived = hashlib.scrypt(
            password.encode("utf-8"),
            salt=salt.encode("utf-8"),
            n=16384,
            r=8,
            p=1,
            dklen=64,
        )
        expected = bytes.fromhex(key_hex)
        return hmac.compare_digest(derived, expected)
    except Exception:
        return False


def _b64url_encode(raw: bytes) -> str:
    return base64.urlsafe_b64encode(raw).rstrip(b"=").decode("ascii")


def _b64url_decode(txt: str) -> bytes:
    pad = "=" * (-len(txt) % 4)
    return base64.urlsafe_b64decode(txt + pad)


def sign_session_token(payload: dict, secret: str) -> str:
    data = _b64url_encode(json.dumps(payload, separators=(",", ":")).encode("utf-8"))
    sig = _b64url_encode(
        hmac.new(secret.encode("utf-8"), data.encode("ascii"), hashlib.sha256).digest()
    )
    return f"{data}.{sig}"


def verify_session_token(token: Optional[str], secret: str) -> Optional[dict]:
    if not token or "." not in token:
        return None
    try:
        data, sig = token.split(".", 1)
        expected_sig = _b64url_encode(
            hmac.new(secret.encode("utf-8"), data.encode("ascii"), hashlib.sha256).digest()
        )
        if not hmac.compare_digest(sig, expected_sig):
            return None
        parsed = json.loads(_b64url_decode(data).decode("utf-8"))
        exp = parsed.get("exp")
        if exp and datetime.now(timezone.utc).timestamp() > exp:
            return None
        return parsed
    except Exception:
        return None


def mask_secret(value: str) -> str:
    s = (value or "").strip()
    if not s:
        return ""
    if len(s) <= 8:
        return "••••••••"
    return f"{s[:4]}••••••••{s[-4:]}"


def append_usage_log(
    event: str,
    actor: str,
    role: str,
    detail: str,
    metric: Optional[str] = None,
) -> None:
    cfg = load_config()
    entry = {
        "id": secrets.token_hex(6),
        "at": datetime.now(timezone.utc).isoformat(),
        "event": event,
        "actor": actor,
        "role": role,
        "detail": detail[:140],
        "metric": metric,
    }
    cfg["usage_log"] = [entry, *cfg.get("usage_log", [])][:100]
    save_config(cfg)


def verify_google_id_token(credential: str, expected_client_id: str) -> dict:
    if not expected_client_id:
        raise ValueError("Google Sign-In is not configured by the Admin yet.")
    url = (
        "https://oauth2.googleapis.com/tokeninfo?id_token="
        + urllib.parse.quote(credential)
    )
    req = urllib.request.Request(url, method="GET")
    try:
        with urllib.request.urlopen(req, timeout=10) as resp:
            info = json.loads(resp.read().decode("utf-8"))
    except urllib.error.HTTPError as exc:
        raise ValueError(f"Google token verification failed ({exc.code}).") from exc
    except Exception as exc:
        raise ValueError(f"Could not reach Google token verification endpoint: {exc}") from exc

    if info.get("aud") != expected_client_id:
        raise ValueError("Google token audience mismatch (check Client ID).")
    if str(info.get("email_verified")).lower() != "true":
        raise ValueError("Google email is not verified.")
    email = str(info.get("email", "")).strip().lower()
    return {
        "email": email,
        "name": info.get("name") or email or "Google User",
        "picture": info.get("picture") or "",
    }


def build_public_session(session: Optional[dict], cfg: Optional[dict] = None) -> dict:
    cfg = cfg or load_config()
    active_provider = cfg.get("default_provider", "gemini")
    active_key = (cfg.get("api_keys") or {}).get(active_provider, "")
    return {
        "user": {
            "name": session.get("name"),
            "email": session.get("email"),
            "role": session.get("role", "user"),
            "persona": session.get("persona", "kitchen"),
            "provider": session.get("auth_provider", "local"),
            "picture": session.get("picture", ""),
        }
        if session
        else None,
        "adminConfigured": bool(cfg.get("admin_pass_hash")),
        "googleClientId": cfg.get("google_client_id", ""),
        "requireUserLogin": bool(cfg.get("require_user_login", False)),
        "allowGuestAccess": bool(cfg.get("allow_guest_access", True)),
        "serverEngine": {
            "configured": bool(active_key),
            "provider": active_provider,
            "model": cfg.get("default_model", "gemini-3.5-flash-lite"),
        },
        "providerModels": PROVIDER_MODELS,
    }


def load_saved_reports() -> list:
    if REPORTS_FILE.exists():
        try:
            return json.loads(REPORTS_FILE.read_text(encoding="utf-8"))
        except Exception:
            return []
    return []


def save_saved_reports(reports: list) -> None:
    try:
        DATA_DIR.mkdir(parents=True, exist_ok=True)
        REPORTS_FILE.write_text(json.dumps(reports[:50], indent=2), encoding="utf-8")
    except Exception:
        pass


def verify_provider_key(provider: str, api_key: str) -> dict:
    key = (api_key or "").strip()
    if not key:
        return {"ok": False, "error": "No API key provided."}
    try:
        if provider == "gemini":
            url = f"https://generativelanguage.googleapis.com/v1beta/models?key={urllib.parse.quote(key)}"
            req = urllib.request.Request(url, method="GET")
            with urllib.request.urlopen(req, timeout=8) as resp:
                data = json.loads(resp.read().decode("utf-8"))
                models = [
                    m["name"].replace("models/", "")
                    for m in data.get("models", [])
                    if "generateContent" in (m.get("supportedGenerationMethods") or [])
                ][:8]
                return {"ok": True, "models": models or PROVIDER_MODELS["gemini"]}
        if provider == "groq":
            req = urllib.request.Request(
                "https://api.groq.com/openai/v1/models",
                headers={"Authorization": f"Bearer {key}", "User-Agent": "FoodBachao/1.0"},
                method="GET",
            )
            with urllib.request.urlopen(req, timeout=8) as resp:
                data = json.loads(resp.read().decode("utf-8"))
                models = [m["id"] for m in data.get("data", [])][:8]
                return {"ok": True, "models": models or PROVIDER_MODELS["groq"]}
        if provider == "openrouter":
            req = urllib.request.Request(
                "https://openrouter.ai/api/v1/models",
                headers={"Authorization": f"Bearer {key}", "User-Agent": "FoodBachao/1.0"},
                method="GET",
            )
            with urllib.request.urlopen(req, timeout=8) as resp:
                return {"ok": True, "models": PROVIDER_MODELS["openrouter"]}
    except Exception as exc:
        return {"ok": False, "error": str(exc)}
    return {"ok": False, "error": "Unsupported provider."}


def _call_advisor_provider(provider: str, model: str, api_key: str, system_prompt: str, question: str) -> Optional[dict]:
    if not api_key:
        return None
    if provider == "gemini":
        candidates = list(dict.fromkeys([model, "gemini-3.5-flash-lite", "gemini-flash-lite-latest"]))
        for candidate_model in candidates:
            try:
                url = f"https://generativelanguage.googleapis.com/v1beta/models/{urllib.parse.quote(candidate_model)}:generateContent?key={urllib.parse.quote(api_key)}"
                body = json.dumps(
                    {
                        "contents": [
                            {"role": "user", "parts": [{"text": f"{system_prompt}\n\nQuestion: {question}"}]}
                        ]
                    }
                ).encode("utf-8")
                req = urllib.request.Request(
                    url, data=body, headers={"Content-Type": "application/json"}, method="POST"
                )
                with urllib.request.urlopen(req, timeout=18) as resp:
                    data = json.loads(resp.read().decode("utf-8"))
                    answer = data["candidates"][0]["content"]["parts"][0]["text"]
                    return {"answer": answer, "mode": "live-gemini"}
            except Exception:
                continue
        return None

    if provider in ("groq", "openrouter"):
        endpoint = (
            "https://api.groq.com/openai/v1/chat/completions"
            if provider == "groq"
            else "https://openrouter.ai/api/v1/chat/completions"
        )
        chosen_model = model if model in PROVIDER_MODELS.get(provider, []) else PROVIDER_MODELS[provider][0]
        body = json.dumps(
            {
                "model": chosen_model,
                "messages": [
                    {"role": "system", "content": system_prompt},
                    {"role": "user", "content": question},
                ],
            }
        ).encode("utf-8")
        req = urllib.request.Request(
            endpoint,
            data=body,
            headers={
                "Authorization": f"Bearer {api_key}",
                "Content-Type": "application/json",
                "User-Agent": "FoodBachao/1.0",
            },
            method="POST",
        )
        with urllib.request.urlopen(req, timeout=15) as resp:
            data = json.loads(resp.read().decode("utf-8"))
            answer = data["choices"][0]["message"]["content"]
            return {"answer": answer, "mode": f"live-{provider}"}
    return None


def ask_operations_advisor(question: str, context_summary: dict, cfg: dict) -> dict:
    primary_provider = cfg.get("default_provider", "gemini")
    primary_model = cfg.get("default_model", "gemini-3.5-flash-lite")
    keys = cfg.get("api_keys") or {}

    system_prompt = (
        "You are the Food Bachao Operations Advisor for Team TORRENT (SciX India Hackathon). "
        "Give concise, practical answers grounded in institutional kitchen forecasting, FSSAI 2019 surplus safety rules, "
        "and MoEFCC SWM Rules 2026 (100+ kg/day bulk generators). Context: "
        + json.dumps(context_summary)
    )

    provider_order = list(dict.fromkeys([primary_provider, "groq", "gemini", "openrouter"]))
    for p in provider_order:
        key = keys.get(p, "").strip()
        if not key:
            continue
        model = primary_model if p == primary_provider else PROVIDER_MODELS[p][0]
        try:
            res = _call_advisor_provider(p, model, key, system_prompt, question)
            if res:
                return res
        except Exception:
            continue

    # Empirical / offline-safe fallback grounded in live SQLite telemetry
    q_low = question.lower()
    kpis = context_summary.get("kpis", {})
    pending = context_summary.get("pending_verification", 0)
    avail = context_summary.get("available_for_ngo", 0)
    expiring = context_summary.get("expiring_items", [])

    if "fssai" in q_low or "safe" in q_low or "temp" in q_low:
        ans = (
            f"Under FSSAI Recovery & Distribution of Surplus Food Regulations (2019), hot cooked meals must stay >60°C "
            f"(or chilled <5°C) and be redistributed within 4 hours of preparation. Currently {pending} batch(es) await staff sign-off; "
            "anything exceeding safe limits should be routed to GreenLoop Compost & Biogas under SWM Rules 2026."
        )
    elif "ngo" in q_low or "match" in q_low or "pickup" in q_low:
        ans = (
            f"There are currently {avail} verified surplus batch(es) ready for matching. Our Haversine scorer weights "
            "proximity (45 pts), capacity fit (30 pts), food-type compatibility (15 pts), and NGO verification (10 pts) "
            "to prioritize partners like Annapurna Seva Trust and Robin Hood Army in Salt Lake."
        )
    elif "inventory" in q_low or "expir" in q_low or "stock" in q_low:
        exp_txt = ", ".join(expiring) if expiring else "no critical items"
        ans = (
            f"Inventory prioritization check: {exp_txt} should be scheduled into tomorrow's meal prep first to prevent "
            "pre-cooking spoilage, while restocking only to the RandomForest predicted demand."
        )
    else:
        ans = (
            f"Empirical Ecosystem Summary: {kpis.get('food_saved_kg', 0)} kg waste prevented via ML forecasting and "
            f"{kpis.get('food_redistributed_kg', 0)} kg safely redistributed (~{kpis.get('beneficiaries_reached', 0)} beneficiaries). "
            "Tip: Admins can add a free Gemini/Groq/OpenRouter API key in Admin Console to upgrade this Advisor to live LLM responses."
        )
    return {"answer": ans, "mode": "empirical-local"}
