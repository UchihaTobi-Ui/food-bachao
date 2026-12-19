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

from db import get_database_status, kv_get, kv_set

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
        "gemini-3.1-flash-lite",
        "gemini-3-flash-preview",
        "gemini-flash-latest",
        "gemini-flash-lite-latest",
        "gemini-3.5-flash",
        "gemini-3.8-flash",
        "gemini-pro-latest",
    ],
    "groq": [
        "openai/gpt-oss-20b",
        "openai/gpt-oss-120b",
        "qwen/qwen3.8-27b",
        "allam-2-7b",
        "openai/gpt-oss-safeguard-20b",
        "meta-llama/llama-prompt-guard-2-22m",
        "meta-llama/llama-prompt-guard-2-86m",
        "whisper-large-v3",
        "whisper-large-v3-turbo",
        "canopylabs/orpheus-v1-english",
        "canopylabs/orpheus-arabic-saudi",
    ],
    "openrouter": [
        "google/gemini-2.0-flash-exp:free",
        "meta-llama/llama-3.3-70b-instruct:free",
    ],
}

MODEL_CATALOG = {
    "gemini": [
        {"id": "gemini-3.5-flash-lite", "label": "Gemini 3.5 Flash-Lite", "tag": "Fast · Default", "chat": True},
        {"id": "gemini-3.1-flash-lite", "label": "Gemini 3.1 Flash-Lite", "tag": "Fast", "chat": True},
        {"id": "gemini-3-flash-preview", "label": "Gemini 3 Flash Preview", "tag": "Preview", "chat": True},
        {"id": "gemini-flash-latest", "label": "Gemini Flash Latest", "tag": "Balanced", "chat": True},
        {"id": "gemini-flash-lite-latest", "label": "Gemini Flash-Lite Latest", "tag": "Ultra-Fast", "chat": True},
        {"id": "gemini-3.5-flash", "label": "Gemini 3.5 Flash", "tag": "Reasoning", "chat": True},
        {"id": "gemini-3.8-flash", "label": "Gemini 3.8 Flash", "tag": "Next-Gen", "chat": True},
        {"id": "gemini-pro-latest", "label": "Gemini Pro Latest", "tag": "Pro Flagship", "chat": True},
    ],
    "groq": [
        {"id": "openai/gpt-oss-20b", "label": "GPT-OSS 20B", "tag": "Fast Chat", "chat": True},
        {"id": "openai/gpt-oss-120b", "label": "GPT-OSS 120B", "tag": "Flagship Reasoning", "chat": True},
        {"id": "qwen/qwen3.8-27b", "label": "Qwen 3.8 27B", "tag": "Reasoning", "chat": True},
        {"id": "allam-2-7b", "label": "ALLaM 2 7B", "tag": "Multilingual", "chat": True},
        {"id": "openai/gpt-oss-safeguard-20b", "label": "GPT-OSS Safeguard 20B", "tag": "Safety Chat", "chat": True},
        {"id": "meta-llama/llama-prompt-guard-2-22m", "label": "Llama Prompt Guard 2 22M", "tag": "Safety Guard", "chat": False},
        {"id": "meta-llama/llama-prompt-guard-2-86m", "label": "Llama Prompt Guard 2 86M", "tag": "Safety Guard", "chat": False},
        {"id": "whisper-large-v3", "label": "Whisper Large v3", "tag": "Speech-to-Text", "chat": False},
        {"id": "whisper-large-v3-turbo", "label": "Whisper Large v3 Turbo", "tag": "Speech-to-Text", "chat": False},
        {"id": "canopylabs/orpheus-v1-english", "label": "Orpheus v1 English", "tag": "Text-to-Speech", "chat": False},
        {"id": "canopylabs/orpheus-arabic-saudi", "label": "Orpheus Arabic Saudi", "tag": "Text-to-Speech", "chat": False},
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
    raw_pg = kv_get("auth_config")
    saved = None
    if raw_pg:
        try:
            saved = json.loads(raw_pg)
        except Exception:
            saved = None
    if saved is None:
        target = CONFIG_FILE if CONFIG_FILE.exists() else SEED_CONFIG_FILE
        if target.exists():
            try:
                saved = json.loads(target.read_text(encoding="utf-8"))
            except Exception:
                saved = None
    if saved is not None:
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
    save_config(base)
    return base


def save_config(cfg: dict) -> None:
    serialized = json.dumps(cfg, indent=2)
    kv_set("auth_config", serialized)
    try:
        DATA_DIR.mkdir(parents=True, exist_ok=True)
        CONFIG_FILE.write_text(serialized, encoding="utf-8")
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
            "availableProviders": [
                p for p in ("gemini", "groq", "openrouter") if (cfg.get("api_keys") or {}).get(p)
            ],
        },
        "providerModels": PROVIDER_MODELS,
        "modelCatalog": MODEL_CATALOG,
        "database": get_database_status(),
    }


def load_saved_reports() -> list:
    raw_pg = kv_get("saved_reports")
    if raw_pg:
        try:
            return json.loads(raw_pg)
        except Exception:
            pass
    if REPORTS_FILE.exists():
        try:
            return json.loads(REPORTS_FILE.read_text(encoding="utf-8"))
        except Exception:
            return []
    return []


def save_saved_reports(reports: list) -> None:
    serialized = json.dumps(reports[:50], indent=2)
    kv_set("saved_reports", serialized)
    try:
        DATA_DIR.mkdir(parents=True, exist_ok=True)
        REPORTS_FILE.write_text(serialized, encoding="utf-8")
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
                models = [m["id"] for m in data.get("data", [])]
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
        url = f"https://generativelanguage.googleapis.com/v1beta/models/{urllib.parse.quote(model)}:generateContent?key={urllib.parse.quote(api_key)}"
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
            return {"answer": answer, "mode": f"live-gemini · {model}", "model": model, "provider": "gemini"}

    if provider in ("groq", "openrouter"):
        endpoint = (
            "https://api.groq.com/openai/v1/chat/completions"
            if provider == "groq"
            else "https://openrouter.ai/api/v1/chat/completions"
        )
        chosen_model = model if model in PROVIDER_MODELS.get(provider, []) else PROVIDER_MODELS[provider][0]
        # Non-chat Groq models (Whisper STT, Orpheus TTS, Prompt Guard) cannot answer free-form chat directly;
        # evaluate/route cleanly via GPT-OSS 20B while preserving transparent attribution.
        note_prefix = ""
        if provider == "groq":
            meta = next((m for m in MODEL_CATALOG["groq"] if m["id"] == chosen_model), None)
            if meta and not meta["chat"]:
                note_prefix = f"[{meta['label']} ({meta['tag']}) is a specialized non-chat model — answered via Groq GPT-OSS 20B]\n\n"
                chosen_model = "openai/gpt-oss-20b"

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
        with urllib.request.urlopen(req, timeout=18) as resp:
            data = json.loads(resp.read().decode("utf-8"))
            msg = data["choices"][0]["message"]
            answer = (msg.get("content") or msg.get("reasoning") or "").strip()
            if not answer:
                raise ValueError("Empty response from provider")
            return {
                "answer": note_prefix + answer,
                "mode": f"live-{provider} · {chosen_model}",
                "model": chosen_model,
                "provider": provider,
            }
    return None


def ask_operations_advisor(
    question: str,
    context_summary: dict,
    cfg: dict,
    requested_provider: Optional[str] = None,
    requested_model: Optional[str] = None,
) -> dict:
    primary_provider = (
        requested_provider
        if requested_provider in ("gemini", "groq", "openrouter")
        else cfg.get("default_provider", "gemini")
    )
    primary_model = (
        requested_model.strip()
        if requested_model and requested_model.strip()
        else cfg.get("default_model", "gemini-3.5-flash-lite")
    )
    keys = cfg.get("api_keys") or {}

    system_prompt = (
        "You are the Food Bachao Operations Advisor for Team Torrent. "
        "Give concise, practical answers grounded in institutional kitchen forecasting, FSSAI 2019 surplus safety rules, "
        "and MoEFCC SWM Rules 2026 (100+ kg/day bulk generators). Context: "
        + json.dumps(context_summary)
    )

    # First try the exact user-requested provider & model
    if keys.get(primary_provider, "").strip():
        try:
            res = _call_advisor_provider(
                primary_provider, primary_model, keys[primary_provider].strip(), system_prompt, question
            )
            if res:
                return res
        except Exception:
            pass

    # Fallback across reliable models & configured providers
    fallback_attempts = [
        ("gemini", "gemini-3.5-flash-lite"),
        ("gemini", "gemini-flash-lite-latest"),
        ("groq", "openai/gpt-oss-20b"),
        ("groq", "qwen/qwen3.8-27b"),
    ]
    for p, m in fallback_attempts:
        key = keys.get(p, "").strip()
        if not key:
            continue
        try:
            res = _call_advisor_provider(p, m, key, system_prompt, question)
            if res:
                if requested_model and res.get("model") != requested_model:
                    res["mode"] = f"{res['mode']} (fallback from {requested_model})"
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
