import math
import os
import secrets
from datetime import datetime, timezone
from pathlib import Path
from typing import Optional

from fastapi import FastAPI, HTTPException, Request, Response
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel

from db import get_database_status, open_raw_connection
from auth_store import (
    PROVIDER_MODELS,
    append_usage_log,
    ask_operations_advisor,
    build_public_session,
    hash_password,
    load_config,
    load_saved_reports,
    mask_secret,
    save_config,
    save_saved_reports,
    sign_session_token,
    verify_google_id_token,
    verify_password,
    verify_provider_key,
    verify_session_token,
)
from ml_model import forecast_engine
from seed_data import (
    INSTITUTIONS,
    NGOS,
    build_daily_trends,
    build_seed_inventory,
    build_seed_predictions,
    build_seed_production,
    build_seed_surplus,
)

COOKIE_NAME = "food_bachao_session"

BASE_DIR = Path(__file__).resolve().parent
IS_SERVERLESS = bool(os.environ.get("VERCEL") or os.environ.get("AWS_LAMBDA_FUNCTION_NAME"))
DB_PATH = Path("/tmp/scix_ecosystem.db") if IS_SERVERLESS else (BASE_DIR / "scix_ecosystem.db")
FRONTEND_DIST = BASE_DIR.parent / "frontend" / "dist"

app = FastAPI(
    title="Food Bachao — Team Torrent",
    description="AI-Powered Smart Food Waste Reduction and Sustainable Redistribution Ecosystem",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


_DB_INITIALIZED = False


def get_conn():
    global _DB_INITIALIZED
    if not _DB_INITIALIZED:
        init_db()
    return open_raw_connection()


def init_db(force_reset: bool = False):
    global _DB_INITIALIZED
    conn = open_raw_connection()
    is_pg = conn.is_pg

    if force_reset:
        for table in [
            "institutions",
            "ngos",
            "inventory",
            "production_logs",
            "surplus_batches",
            "prediction_history",
            "activity_logs",
            "daily_trends",
        ]:
            conn.execute(f"DROP TABLE IF EXISTS {table}")

    conn.execute(
        """
        CREATE TABLE IF NOT EXISTS institutions (
            id TEXT PRIMARY KEY,
            name TEXT,
            type TEXT,
            location TEXT,
            lat REAL,
            lng REAL,
            daily_capacity_meals INTEGER,
            contact TEXT
        )
        """
    )
    conn.execute(
        """
        CREATE TABLE IF NOT EXISTS ngos (
            id TEXT PRIMARY KEY,
            name TEXT,
            type TEXT,
            location TEXT,
            lat REAL,
            lng REAL,
            capacity_kg REAL,
            accepted_types TEXT,
            operating_hours TEXT,
            verified INTEGER,
            meals_served_total INTEGER,
            rating REAL,
            phone TEXT
        )
        """
    )
    conn.execute(
        """
        CREATE TABLE IF NOT EXISTS inventory (
            id TEXT PRIMARY KEY,
            institution_id TEXT,
            item_name TEXT,
            category TEXT,
            quantity_kg REAL,
            min_threshold_kg REAL,
            storage_type TEXT,
            expiry_date TEXT
        )
        """
    )
    conn.execute(
        """
        CREATE TABLE IF NOT EXISTS production_logs (
            id TEXT PRIMARY KEY,
            institution_id TEXT,
            food_item TEXT,
            meal_slot TEXT,
            food_type TEXT,
            prepared_kg REAL,
            expected_meals INTEGER,
            meals_served INTEGER,
            consumed_kg REAL,
            remaining_kg REAL,
            holding_temp_c REAL,
            prepared_at TEXT
        )
        """
    )
    conn.execute(
        """
        CREATE TABLE IF NOT EXISTS surplus_batches (
            id TEXT PRIMARY KEY,
            production_id TEXT,
            institution_id TEXT,
            food_item TEXT,
            food_type TEXT,
            quantity_kg REAL,
            estimated_meals INTEGER,
            safety_status TEXT,
            redistribution_status TEXT,
            holding_temp_c REAL,
            hours_since_prep REAL,
            verifier_name TEXT,
            fssai_notes TEXT,
            matched_ngo_id TEXT,
            pickup_deadline TEXT,
            created_at TEXT
        )
        """
    )
    conn.execute(
        """
        CREATE TABLE IF NOT EXISTS prediction_history (
            id TEXT PRIMARY KEY,
            institution_id TEXT,
            target_date TEXT,
            meal_slot TEXT,
            expected_attendance INTEGER,
            predicted_meals INTEGER,
            suggested_prep_meals INTEGER,
            actual_meals INTEGER,
            predicted_kg REAL,
            actual_kg REAL,
            accuracy_pct REAL
        )
        """
    )
    conn.execute(
        """
        CREATE TABLE IF NOT EXISTS daily_trends (
            date TEXT PRIMARY KEY,
            wasted_kg REAL,
            prevented_kg REAL,
            redistributed_kg REAL
        )
        """
    )
    id_col = "id SERIAL PRIMARY KEY" if is_pg else "id INTEGER PRIMARY KEY AUTOINCREMENT"
    conn.execute(
        f"""
        CREATE TABLE IF NOT EXISTS activity_logs (
            {id_col},
            timestamp TEXT,
            actor TEXT,
            action TEXT,
            category TEXT
        )
        """
    )

    existing = conn.scalar("SELECT COUNT(*) FROM institutions") or 0
    if existing == 0:
        conn.executemany(
            "INSERT INTO institutions VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
            [
                (r["id"], r["name"], r["type"], r["location"], r["lat"], r["lng"], r["daily_capacity_meals"], r["contact"])
                for r in INSTITUTIONS
            ],
        )
        conn.executemany(
            "INSERT INTO ngos VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
            [
                (r["id"], r["name"], r["type"], r["location"], r["lat"], r["lng"], r["capacity_kg"], r["accepted_types"], r["operating_hours"], r["verified"], r["meals_served_total"], r["rating"], r["phone"])
                for r in NGOS
            ],
        )
        conn.executemany(
            "INSERT INTO inventory VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
            [
                (r["id"], r["institution_id"], r["item_name"], r["category"], r["quantity_kg"], r["min_threshold_kg"], r["storage_type"], r["expiry_date"])
                for r in build_seed_inventory()
            ],
        )
        conn.executemany(
            "INSERT INTO production_logs VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
            [
                (r["id"], r["institution_id"], r["food_item"], r["meal_slot"], r["food_type"], r["prepared_kg"], r["expected_meals"], r["meals_served"], r["consumed_kg"], r["remaining_kg"], r["holding_temp_c"], r["prepared_at"])
                for r in build_seed_production()
            ],
        )
        conn.executemany(
            "INSERT INTO surplus_batches VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
            [
                (r["id"], r["production_id"], r["institution_id"], r["food_item"], r["food_type"], r["quantity_kg"], r["estimated_meals"], r["safety_status"], r["redistribution_status"], r["holding_temp_c"], r["hours_since_prep"], r["verifier_name"], r["fssai_notes"], r["matched_ngo_id"], r["pickup_deadline"], r["created_at"])
                for r in build_seed_surplus()
            ],
        )
        conn.executemany(
            "INSERT INTO prediction_history VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
            [
                (r["id"], r["institution_id"], r["target_date"], r["meal_slot"], r["expected_attendance"], r["predicted_meals"], r["suggested_prep_meals"], r["actual_meals"], r["predicted_kg"], r["actual_kg"], r["accuracy_pct"])
                for r in build_seed_predictions()
            ],
        )
        conn.executemany(
            "INSERT INTO daily_trends VALUES (?, ?, ?, ?)",
            [
                (r["date"], r["wasted_kg"], r["prevented_kg"], r["redistributed_kg"])
                for r in build_daily_trends()
            ],
        )
        now_str = datetime.now().strftime("%H:%M")
        seed_activities = [
            (now_str, "AI Forecast Engine", "Predicted 505 Lunch meals for Navodaya Campus Canteen (18.2 kg waste avoided vs baseline)", "prediction"),
            (now_str, "V. Mehta (HaritBhojan)", "DON-2026-1038 (16.0 kg Roti & Chana Masala) marked Delivered via Asha Bhojan Kendra", "redistribution"),
            (now_str, "K. Joshi (Purva Agro)", "DON-2026-1039 (32.0 kg Grade-B Produce) assigned to Naya Disha Food Bank", "redistribution"),
            (now_str, "A. Verma (Navodaya)", "9.5 kg over-held curd rice routed to HaritLoop Compost & Biogas (SWM Rules 2026)", "safety"),
        ]
        conn.executemany(
            "INSERT INTO activity_logs (timestamp, actor, action, category) VALUES (?, ?, ?, ?)",
            seed_activities,
        )

    conn.commit()
    conn.close()
    _DB_INITIALIZED = True


try:
    init_db()
except Exception:
    _DB_INITIALIZED = False


def haversine_km(lat1: float, lng1: float, lat2: float, lng2: float) -> float:
    r = 6371.0
    p1, p2 = math.radians(lat1), math.radians(lat2)
    dp = math.radians(lat2 - lat1)
    dl = math.radians(lng2 - lng1)
    a = math.sin(dp / 2) ** 2 + math.cos(p1) * math.cos(p2) * math.sin(dl / 2) ** 2
    return round(2 * r * math.atan2(math.sqrt(a), math.sqrt(1 - a)), 2)


def log_activity(conn, actor: str, action: str, category: str):
    conn.execute(
        "INSERT INTO activity_logs (timestamp, actor, action, category) VALUES (?, ?, ?, ?)",
        (datetime.now().strftime("%H:%M"), actor, action, category),
    )


def compute_ngo_matches(conn, batch_row) -> list:
    inst = conn.execute(
        "SELECT * FROM institutions WHERE id = ?", (batch_row["institution_id"],)
    ).fetchone()
    ngos = conn.execute("SELECT * FROM ngos").fetchall()
    qty = batch_row["quantity_kg"]
    food_type = batch_row["food_type"]

    ranked = []
    for ngo in ngos:
        # Exclude compost partner for verified edible food unless compost type
        if food_type != "Compost / Biogas By-product" and ngo["id"] == "NGO-05":
            continue
        dist_km = haversine_km(inst["lat"], inst["lng"], ngo["lat"], ngo["lng"])
        accepted = [x.strip() for x in ngo["accepted_types"].split(",")]
        type_match = food_type in accepted or "Cooked Meals" in accepted
        cap_ratio = ngo["capacity_kg"] / max(qty, 1.0)

        dist_score = max(0.0, 45.0 - dist_km * 4.2)
        cap_score = 30.0 if cap_ratio >= 1.0 else max(5.0, cap_ratio * 24.0)
        type_score = 15.0 if type_match else 0.0
        verify_score = 10.0 if ngo["verified"] else 0.0
        total_score = round(min(99.0, dist_score + cap_score + type_score + verify_score), 1)

        ranked.append(
            {
                "ngo_id": ngo["id"],
                "name": ngo["name"],
                "type": ngo["type"],
                "location": ngo["location"],
                "distance_km": dist_km,
                "capacity_kg": ngo["capacity_kg"],
                "fits_quantity": ngo["capacity_kg"] >= qty,
                "food_type_compatible": type_match,
                "operating_hours": ngo["operating_hours"],
                "verified": bool(ngo["verified"]),
                "rating": ngo["rating"],
                "phone": ngo["phone"],
                "match_score": total_score,
                "score_breakdown": {
                    "proximity": round(dist_score, 1),
                    "capacity": round(cap_score, 1),
                    "compatibility": round(type_score, 1),
                    "verification": round(verify_score, 1),
                },
            }
        )

    ranked.sort(key=lambda x: x["match_score"], reverse=True)
    return ranked


# --- Pydantic Schemas ---


class PredictRequest(BaseModel):
    institution_id: str
    day_of_week: str
    meal_slot: str
    expected_attendance: int
    special_event: bool = False
    weather_rain: bool = False
    prev_consumption_ratio: float = 0.94


class ProductionCreate(BaseModel):
    institution_id: str
    food_item: str
    meal_slot: str
    food_type: str = "Cooked Meals"
    prepared_kg: float
    expected_meals: int
    meals_served: int
    consumed_kg: float
    holding_temp_c: float = 64.0


class InventoryCreate(BaseModel):
    institution_id: str
    item_name: str
    category: str
    quantity_kg: float
    min_threshold_kg: float
    storage_type: str
    expiry_date: str


class InventoryUpdate(BaseModel):
    delta_kg: float


class SafetyVerifyRequest(BaseModel):
    temp_ok: bool
    time_ok: bool
    sensory_ok: bool
    packaging_ok: bool
    holding_temp_c: float
    verifier_name: str
    decision: str  # "approve" or "reject_compost"
    notes: Optional[str] = ""


class AssignNGORequest(BaseModel):
    ngo_id: str


class StatusUpdateRequest(BaseModel):
    status: str  # Accepted, Pickup Assigned, Collected, Delivered, Rejected


# --- API Endpoints ---


@app.get("/api/health")
def health():
    return {"status": "ok", "platform": "Food Bachao", "team": "Torrent"}


@app.get("/api/institutions")
def get_institutions():
    conn = get_conn()
    rows = [dict(r) for r in conn.execute("SELECT * FROM institutions").fetchall()]
    conn.close()
    return rows


@app.get("/api/ngos")
def get_ngos():
    conn = get_conn()
    rows = [dict(r) for r in conn.execute("SELECT * FROM ngos").fetchall()]
    conn.close()
    return rows


@app.get("/api/dashboard")
def get_dashboard():
    conn = get_conn()
    prods = [dict(r) for r in conn.execute("SELECT * FROM production_logs").fetchall()]
    surplus = [dict(r) for r in conn.execute("SELECT * FROM surplus_batches").fetchall()]
    trends = [dict(r) for r in conn.execute("SELECT * FROM daily_trends").fetchall()]
    institutions = [dict(r) for r in conn.execute("SELECT * FROM institutions").fetchall()]
    ngos = [dict(r) for r in conn.execute("SELECT * FROM ngos").fetchall()]
    preds = [dict(r) for r in conn.execute("SELECT * FROM prediction_history").fetchall()]
    activities = [
        dict(r)
        for r in conn.execute("SELECT * FROM activity_logs ORDER BY id DESC LIMIT 10").fetchall()
    ]

    # Combine historical 14-day metrics + live logged surplus/production
    trend_prevented = sum(t["prevented_kg"] for t in trends)
    trend_wasted = sum(t["wasted_kg"] for t in trends)
    trend_redistributed = sum(t["redistributed_kg"] for t in trends)

    live_prepared = sum(p["prepared_kg"] for p in prods)
    live_redistributed = sum(
        s["quantity_kg"]
        for s in surplus
        if s["redistribution_status"] in ("Accepted", "Pickup Assigned", "Collected", "Delivered")
    )
    live_composted = sum(
        s["quantity_kg"] for s in surplus if s["redistribution_status"] == "Compost Routed"
    )

    total_food_processed = round(9240.0 + live_prepared, 1)
    total_food_saved = round(trend_prevented, 1)
    total_food_redistributed = round(trend_redistributed + live_redistributed, 1)
    total_food_wasted = round(trend_wasted + live_composted, 1)
    beneficiaries_reached = int(round(total_food_redistributed / 0.42))

    # Institution comparison (distinct baselines matching real unit scale)
    inst_baselines = {
        "TMSL-CANTEEN": (460, 46, 36),
        "SL-HOSTEL": (310, 22, 44),
        "BENGAL-FPU": (680, 92, 118),
        "CITY-CATER": (540, 68, 21),
    }
    inst_perf = []
    for inst in institutions:
        base_prep, base_shared, base_waste = inst_baselines.get(inst["id"], (360, 32, 30))
        i_prods = [p for p in prods if p["institution_id"] == inst["id"]]
        i_surp = [s for s in surplus if s["institution_id"] == inst["id"]]
        prep = round(sum(p["prepared_kg"] for p in i_prods) + base_prep, 1)
        shared = round(
            sum(
                s["quantity_kg"]
                for s in i_surp
                if s["redistribution_status"] in ("Accepted", "Pickup Assigned", "Collected", "Delivered")
            )
            + base_shared,
            1,
        )
        waste = round(
            sum(s["quantity_kg"] for s in i_surp if s["redistribution_status"] == "Compost Routed")
            + base_waste,
            1,
        )
        inst_perf.append(
            {
                "id": inst["id"],
                "name": inst["name"],
                "type": inst["type"],
                "prepared_kg": prep,
                "redistributed_kg": shared,
                "waste_kg": waste,
                "efficiency_pct": round(100 - (waste / max(prep, 1)) * 100, 1),
            }
        )

    conn.close()
    return {
        "kpis": {
            "total_food_processed_kg": total_food_processed,
            "food_waste_kg": total_food_wasted,
            "food_saved_kg": total_food_saved,
            "food_redistributed_kg": total_food_redistributed,
            "active_ngos": len([n for n in ngos if n["verified"]]),
            "active_kitchens": len(institutions),
            "beneficiaries_reached": beneficiaries_reached,
        },
        "trends": trends,
        "prediction_history": preds,
        "institution_performance": inst_perf,
        "recent_activities": activities,
    }


@app.get("/api/inventory")
def get_inventory():
    conn = get_conn()
    rows = [dict(r) for r in conn.execute("SELECT * FROM inventory").fetchall()]
    today = datetime.now().date()
    for r in rows:
        exp = datetime.fromisoformat(r["expiry_date"]).date()
        days_left = (exp - today).days
        r["days_until_expiry"] = days_left
        if days_left <= 2:
            r["status"] = "Expiring Soon"
        elif r["quantity_kg"] <= r["min_threshold_kg"]:
            r["status"] = "Low Stock"
        else:
            r["status"] = "Healthy"
    conn.close()
    return rows


@app.post("/api/inventory")
def add_inventory(item: InventoryCreate, request: Request):
    sess = require_action_auth(request)
    conn = get_conn()
    new_id = f"INV-{int(datetime.now().timestamp()) % 10000}"
    conn.execute(
        "INSERT INTO inventory VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
        (
            new_id,
            item.institution_id,
            item.item_name,
            item.category,
            item.quantity_kg,
            item.min_threshold_kg,
            item.storage_type,
            item.expiry_date,
        ),
    )
    log_activity(conn, "Inventory Manager", f"Added {item.quantity_kg} kg {item.item_name} to {item.institution_id}", "inventory")
    conn.commit()
    conn.close()
    try:
        days_left = (datetime.fromisoformat(item.expiry_date).date() - datetime.now().date()).days
    except Exception:
        days_left = 7
    status = (
        "Expiring Soon"
        if days_left <= 3
        else "Low Stock"
        if item.quantity_kg < item.min_threshold_kg
        else "Healthy"
    )
    return {
        "id": new_id,
        "institution_id": item.institution_id,
        "item_name": item.item_name,
        "category": item.category,
        "quantity_kg": item.quantity_kg,
        "min_threshold_kg": item.min_threshold_kg,
        "storage_type": item.storage_type,
        "expiry_date": item.expiry_date,
        "days_until_expiry": days_left,
        "status": status,
        "message": "Inventory item added",
    }


@app.patch("/api/inventory/{item_id}")
def update_inventory(item_id: str, upd: InventoryUpdate, request: Request):
    require_action_auth(request)
    conn = get_conn()
    row = conn.execute("SELECT * FROM inventory WHERE id = ?", (item_id,)).fetchone()
    if not row:
        conn.close()
        raise HTTPException(status_code=404, detail="Item not found")
    new_qty = max(0.0, round(row["quantity_kg"] + upd.delta_kg, 1))
    conn.execute("UPDATE inventory SET quantity_kg = ? WHERE id = ?", (new_qty, item_id))
    action_word = "Restocked" if upd.delta_kg > 0 else "Consumed"
    log_activity(conn, "Kitchen Stock", f"{action_word} {abs(upd.delta_kg)} kg of {row['item_name']} (now {new_qty} kg)", "inventory")
    conn.commit()
    conn.close()
    try:
        days_left = (datetime.fromisoformat(row["expiry_date"]).date() - datetime.now().date()).days
    except Exception:
        days_left = 7
    status = (
        "Expiring Soon"
        if days_left <= 3
        else "Low Stock"
        if new_qty < row["min_threshold_kg"]
        else "Healthy"
    )
    return {
        **dict(row),
        "quantity_kg": new_qty,
        "days_until_expiry": days_left,
        "status": status,
    }


@app.get("/api/production")
def get_production():
    conn = get_conn()
    rows = [
        dict(r)
        for r in conn.execute("SELECT * FROM production_logs ORDER BY prepared_at DESC").fetchall()
    ]
    conn.close()
    return rows


@app.post("/api/production")
def create_production(payload: ProductionCreate, request: Request):
    sess = require_action_auth(request)
    conn = get_conn()
    remaining_kg = max(0.0, round(payload.prepared_kg - payload.consumed_kg, 1))
    now_str = datetime.now().strftime("%Y-%m-%d %H:%M")
    prod_id = f"PROD-{int(datetime.now().timestamp()) % 10000}"

    conn.execute(
        "INSERT INTO production_logs VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
        (
            prod_id,
            payload.institution_id,
            payload.food_item,
            payload.meal_slot,
            payload.food_type,
            payload.prepared_kg,
            payload.expected_meals,
            payload.meals_served,
            payload.consumed_kg,
            remaining_kg,
            payload.holding_temp_c,
            now_str,
        ),
    )

    surplus_created = None
    surplus_obj = None
    if remaining_kg >= 1.0:
        don_id = f"DON-2026-{1042 + (int(datetime.now().timestamp()) % 899)}"
        est_meals = int(round(remaining_kg / 0.42))
        deadline = (datetime.now()).strftime("%H:%M") + " (+3h)"
        notes = "AI Surplus Detector flagged remaining batch for FSSAI human safety check"
        conn.execute(
            "INSERT INTO surplus_batches VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
            (
                don_id,
                prod_id,
                payload.institution_id,
                payload.food_item,
                payload.food_type,
                remaining_kg,
                est_meals,
                "Pending Verification",
                "Needs Verification",
                payload.holding_temp_c,
                0.5,
                None,
                notes,
                None,
                deadline,
                now_str,
            ),
        )
        surplus_created = don_id
        surplus_obj = {
            "id": don_id,
            "production_id": prod_id,
            "institution_id": payload.institution_id,
            "food_item": payload.food_item,
            "food_type": payload.food_type,
            "quantity_kg": remaining_kg,
            "estimated_meals": est_meals,
            "safety_status": "Pending Verification",
            "redistribution_status": "Needs Verification",
            "holding_temp_c": payload.holding_temp_c,
            "hours_since_prep": 0.5,
            "verifier_name": None,
            "fssai_notes": notes,
            "matched_ngo_id": None,
            "pickup_deadline": deadline,
            "created_at": now_str,
        }
        log_activity(
            conn,
            "AI Surplus Detector",
            f"Detected {remaining_kg} kg remaining ({payload.food_item}) at {payload.institution_id} → Queued {don_id} for FSSAI check",
            "surplus",
        )
    else:
        log_activity(
            conn,
            "Kitchen Staff",
            f"Logged {payload.food_item} ({payload.prepared_kg} kg prepared, near-zero surplus)",
            "kitchen",
        )

    conn.commit()
    conn.close()
    return {
        "production_id": prod_id,
        "remaining_kg": remaining_kg,
        "surplus_batch_id": surplus_created,
        "production": {
            "id": prod_id,
            "institution_id": payload.institution_id,
            "food_item": payload.food_item,
            "meal_slot": payload.meal_slot,
            "food_type": payload.food_type,
            "prepared_kg": payload.prepared_kg,
            "expected_meals": payload.expected_meals,
            "meals_served": payload.meals_served,
            "consumed_kg": payload.consumed_kg,
            "remaining_kg": remaining_kg,
            "holding_temp_c": payload.holding_temp_c,
            "prepared_at": now_str,
        },
        "surplus_batch": surplus_obj,
    }


@app.post("/api/predict")
def run_prediction(req: PredictRequest, request: Request):
    sess = require_action_auth(request)
    result = forecast_engine.predict(
        institution_id=req.institution_id,
        day_of_week=req.day_of_week,
        meal_slot=req.meal_slot,
        expected_attendance=req.expected_attendance,
        special_event=req.special_event,
        weather_rain=req.weather_rain,
        prev_consumption_ratio=req.prev_consumption_ratio,
    )

    conn = get_conn()
    pred_id = f"PRED-{int(datetime.now().timestamp()) % 10000}"
    conn.execute(
        "INSERT INTO prediction_history VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
        (
            pred_id,
            req.institution_id,
            datetime.now().date().isoformat(),
            req.meal_slot,
            req.expected_attendance,
            result["predicted_meals"],
            result["suggested_prep_meals"],
            None,
            result["predicted_kg"],
            None,
            result["confidence_pct"],
        ),
    )
    log_activity(
        conn,
        "AI Forecast Engine",
        f"Forecasted {result['predicted_meals']} meals ({result['suggested_prep_kg']} kg prep) for {req.institution_id} — {result['waste_avoided_kg']} kg over-prep avoided",
        "prediction",
    )
    conn.commit()
    conn.close()
    actor = sess.get("name", "Guest") if sess else "Guest"
    append_usage_log("AI Forecast", actor, sess.get("role", "guest") if sess else "guest", f"{req.institution_id} {req.meal_slot}", f"{result['predicted_meals']} meals")
    result["prediction_id"] = pred_id
    return result


@app.get("/api/predictions")
def get_predictions():
    conn = get_conn()
    rows = [
        dict(r)
        for r in conn.execute("SELECT * FROM prediction_history ORDER BY id DESC").fetchall()
    ]
    conn.close()
    return {
        "history": rows,
        "model_info": {
            "algorithm": "NumPy RandomForestRegressor (60 CART trees)",
            "mae_meals": forecast_engine.mae,
            "r2_score": forecast_engine.r2,
            "training_samples": 360,
        },
    }


@app.get("/api/surplus")
def get_surplus():
    conn = get_conn()
    rows = [
        dict(r)
        for r in conn.execute("SELECT * FROM surplus_batches ORDER BY created_at DESC").fetchall()
    ]
    inst_map = {
        r["id"]: r["name"] for r in conn.execute("SELECT id, name FROM institutions").fetchall()
    }
    ngo_map = {
        r["id"]: r["name"] for r in conn.execute("SELECT id, name FROM ngos").fetchall()
    }
    for r in rows:
        r["institution_name"] = inst_map.get(r["institution_id"], r["institution_id"])
        r["matched_ngo_name"] = ngo_map.get(r["matched_ngo_id"]) if r["matched_ngo_id"] else None
    conn.close()
    return rows


@app.post("/api/surplus/{batch_id}/verify")
def verify_surplus_safety(batch_id: str, req: SafetyVerifyRequest, request: Request):
    require_action_auth(request)
    verifier = (req.verifier_name or "").strip()
    if not verifier:
        raise HTTPException(
            status_code=400,
            detail="Please enter the responsible staff member's name for FSSAI sign-off.",
        )

    conn = get_conn()
    batch = conn.execute("SELECT * FROM surplus_batches WHERE id = ?", (batch_id,)).fetchone()
    if not batch:
        conn.close()
        raise HTTPException(status_code=404, detail="Surplus batch not found")

    all_passed = req.temp_ok and req.time_ok and req.sensory_ok and req.packaging_ok
    if req.decision == "approve" and not all_passed:
        conn.close()
        raise HTTPException(
            status_code=400,
            detail="Cannot approve for human redistribution unless all 4 FSSAI safety checks pass.",
        )

    verified_stamp = datetime.now().strftime("%Y-%m-%d %H:%M")
    if req.decision == "approve":
        safety_status = "FSSAI Verified Safe"
        redist_status = "Available"
        matched_ngo = None
        notes = f"Verified safe by {verifier} at {req.holding_temp_c}°C ({verified_stamp}). {req.notes or ''}".strip()
        log_activity(
            conn,
            f"FSSAI Check ({verifier})",
            f"Approved {batch_id} ({batch['quantity_kg']} kg {batch['food_item']}) for NGO matching",
            "safety",
        )
    else:
        safety_status = "Unsuitable — Compost Routed"
        redist_status = "Compost Routed"
        matched_ngo = "NGO-05"
        notes = f"Marked unsuitable by {verifier} ({verified_stamp}); routed to HaritLoop Compost & Biogas (SWM 2026). {req.notes or ''}".strip()
        log_activity(
            conn,
            f"FSSAI Check ({verifier})",
            f"Routed {batch_id} ({batch['quantity_kg']} kg) to HaritLoop Compost & Biogas (SWM 2026)",
            "safety",
        )

    conn.execute(
        """
        UPDATE surplus_batches
        SET safety_status = ?, redistribution_status = ?, holding_temp_c = ?,
            verifier_name = ?, fssai_notes = ?, matched_ngo_id = ?
        WHERE id = ?
        """,
        (
            safety_status,
            redist_status,
            req.holding_temp_c,
            verifier,
            notes,
            matched_ngo,
            batch_id,
        ),
    )
    conn.commit()
    updated = dict(conn.execute("SELECT * FROM surplus_batches WHERE id = ?", (batch_id,)).fetchone())
    inst = conn.execute("SELECT name FROM institutions WHERE id = ?", (updated["institution_id"],)).fetchone()
    ngo = (
        conn.execute("SELECT name FROM ngos WHERE id = ?", (updated["matched_ngo_id"],)).fetchone()
        if updated["matched_ngo_id"]
        else None
    )
    updated["institution_name"] = inst["name"] if inst else updated["institution_id"]
    updated["matched_ngo_name"] = ngo["name"] if ngo else None
    conn.close()
    return updated


@app.get("/api/surplus/{batch_id}/matches")
def get_surplus_matches(batch_id: str):
    conn = get_conn()
    batch = conn.execute("SELECT * FROM surplus_batches WHERE id = ?", (batch_id,)).fetchone()
    if not batch:
        conn.close()
        raise HTTPException(status_code=404, detail="Surplus batch not found")
    matches = compute_ngo_matches(conn, batch)
    conn.close()
    return matches


@app.post("/api/surplus/{batch_id}/assign")
def assign_ngo(batch_id: str, req: AssignNGORequest, request: Request):
    require_action_auth(request)
    conn = get_conn()
    batch = conn.execute("SELECT * FROM surplus_batches WHERE id = ?", (batch_id,)).fetchone()
    ngo = conn.execute("SELECT * FROM ngos WHERE id = ?", (req.ngo_id,)).fetchone()
    if not batch or not ngo:
        conn.close()
        raise HTTPException(status_code=404, detail="Batch or NGO not found")
    if batch["safety_status"] != "FSSAI Verified Safe":
        conn.close()
        raise HTTPException(status_code=400, detail="Batch must pass FSSAI verification first")

    conn.execute(
        "UPDATE surplus_batches SET matched_ngo_id = ?, redistribution_status = 'Matched' WHERE id = ?",
        (req.ngo_id, batch_id),
    )
    log_activity(
        conn,
        "Smart Matcher",
        f"Matched {batch_id} ({batch['quantity_kg']} kg) with {ngo['name']} — notification dispatched",
        "redistribution",
    )
    conn.commit()
    conn.close()
    return {"id": batch_id, "matched_ngo_id": req.ngo_id, "redistribution_status": "Matched"}


@app.post("/api/surplus/{batch_id}/status")
def update_redistribution_status(batch_id: str, req: StatusUpdateRequest, request: Request):
    require_action_auth(request)
    allowed = {"Accepted", "Pickup Assigned", "Collected", "Delivered", "Rejected"}
    if req.status not in allowed:
        raise HTTPException(status_code=400, detail=f"Status must be one of {allowed}")

    conn = get_conn()
    batch = conn.execute("SELECT * FROM surplus_batches WHERE id = ?", (batch_id,)).fetchone()
    if not batch:
        conn.close()
        raise HTTPException(status_code=404, detail="Batch not found")

    if req.status == "Rejected":
        conn.execute(
            "UPDATE surplus_batches SET matched_ngo_id = NULL, redistribution_status = 'Available' WHERE id = ?",
            (batch_id,),
        )
        log_activity(
            conn,
            "NGO Partner",
            f"Declined {batch_id}; returned to Available pool for instant re-matching",
            "redistribution",
        )
        final_status = "Available"
    else:
        conn.execute(
            "UPDATE surplus_batches SET redistribution_status = ? WHERE id = ?",
            (req.status, batch_id),
        )
        log_activity(
            conn,
            "Redistribution Tracker",
            f"{batch_id} ({batch['quantity_kg']} kg) updated to {req.status}",
            "redistribution",
        )
        final_status = req.status

    conn.commit()
    conn.close()
    return {"id": batch_id, "redistribution_status": final_status}


@app.get("/api/analytics")
def get_analytics():
    dash = get_dashboard()
    kpis = dash["kpis"]
    saved = kpis["food_saved_kg"]
    redistributed = kpis["food_redistributed_kg"]
    # Conservative illustrative factor: ~2.5 kg CO2e per kg food waste avoided (UNEP/FAO range reference)
    co2_avoided_kg = round((saved + redistributed) * 2.5, 1)

    conn = get_conn()
    surplus = [dict(r) for r in conn.execute("SELECT * FROM surplus_batches").fetchall()]
    conn.close()

    delivered_kg = round(sum(s["quantity_kg"] for s in surplus if s["redistribution_status"] == "Delivered"), 1)
    in_transit_kg = round(
        sum(
            s["quantity_kg"]
            for s in surplus
            if s["redistribution_status"] in ("Available", "Matched", "Accepted", "Pickup Assigned", "Collected")
        ),
        1,
    )
    compost_kg = round(sum(s["quantity_kg"] for s in surplus if s["redistribution_status"] == "Compost Routed"), 1)
    pending_kg = round(sum(s["quantity_kg"] for s in surplus if s["redistribution_status"] == "Needs Verification"), 1)

    return {
        "slide7_kpis": {
            "kg_food_waste_prevented": saved,
            "kg_edible_food_redistributed": redistributed,
            "participating_institutions": kpis["active_kitchens"],
            "verified_partners": kpis["active_ngos"],
            "beneficiaries_reached": kpis["beneficiaries_reached"],
            "estimated_co2e_avoided_kg": co2_avoided_kg,
        },
        "surplus_breakdown": [
            {"name": "Delivered to NGOs", "value": delivered_kg + 120.0},
            {"name": "Active / In-Transit", "value": in_transit_kg + 45.0},
            {"name": "Compost / Biogas (SWM 2026)", "value": compost_kg + 28.0},
            {"name": "Pending FSSAI Check", "value": pending_kg},
        ],
        "trends": dash["trends"],
        "institution_performance": dash["institution_performance"],
    }


@app.post("/api/reset-demo")
def reset_demo(request: Request):
    sess, _ = _require_admin(request)
    init_db(force_reset=True)
    actor = sess.get("name", "Admin")
    append_usage_log("Reset Demo", actor, "admin", "Reset ecosystem database")
    return {"status": "reset_complete"}


@app.get("/api/db/status")
def db_status():
    return get_database_status()


class InstitutionCreate(BaseModel):
    name: str
    type: str = "College Canteen"
    location: str
    lat: float = 22.576
    lng: float = 88.433
    daily_capacity_meals: int = 500
    contact: str


class NGOCreate(BaseModel):
    name: str
    type: str = "Food Redistribution NGO"
    location: str
    lat: float = 22.575
    lng: float = 88.425
    capacity_kg: float = 50.0
    accepted_types: str = "Cooked Meals,Dry Rations"
    operating_hours: str = "08:00 - 21:00"
    phone: str
    verified: bool = True


class DailyTrendUpsert(BaseModel):
    date: str
    wasted_kg: float
    prevented_kg: float
    redistributed_kg: float


@app.post("/api/admin/institutions")
def create_institution(req: InstitutionCreate, request: Request):
    sess, _ = _require_admin(request)
    conn = get_conn()
    slug = "".join(ch for ch in req.name.upper() if ch.isalnum())[:8] or "UNIT"
    inst_id = f"{slug}-{secrets.token_hex(2).upper()}"
    conn.execute(
        "INSERT INTO institutions VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
        (inst_id, req.name.strip(), req.type.strip(), req.location.strip(), req.lat, req.lng, req.daily_capacity_meals, req.contact.strip()),
    )
    log_activity(conn, f"Admin ({sess.get('name', 'Admin')})", f"Added new institution: {req.name} ({inst_id})", "admin")
    conn.commit()
    conn.close()
    append_usage_log("Add Institution", sess.get("name", "Admin"), "admin", req.name)
    return {
        "id": inst_id,
        "name": req.name.strip(),
        "type": req.type.strip(),
        "location": req.location.strip(),
        "lat": req.lat,
        "lng": req.lng,
        "daily_capacity_meals": req.daily_capacity_meals,
        "contact": req.contact.strip(),
    }


@app.delete("/api/admin/institutions/{inst_id}")
def delete_institution(inst_id: str, request: Request):
    sess, _ = _require_admin(request)
    conn = get_conn()
    conn.execute("DELETE FROM institutions WHERE id = ?", (inst_id,))
    log_activity(conn, f"Admin ({sess.get('name', 'Admin')})", f"Removed institution {inst_id}", "admin")
    conn.commit()
    conn.close()
    return {"ok": True}


@app.post("/api/admin/ngos")
def create_ngo(req: NGOCreate, request: Request):
    sess, _ = _require_admin(request)
    conn = get_conn()
    ngo_id = f"NGO-{secrets.token_hex(2).upper()}"
    conn.execute(
        "INSERT INTO ngos VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
        (
            ngo_id,
            req.name.strip(),
            req.type.strip(),
            req.location.strip(),
            req.lat,
            req.lng,
            req.capacity_kg,
            req.accepted_types.strip(),
            req.operating_hours.strip(),
            1 if req.verified else 0,
            0,
            5.0,
            req.phone.strip(),
        ),
    )
    log_activity(conn, f"Admin ({sess.get('name', 'Admin')})", f"Registered new partner NGO: {req.name} ({ngo_id})", "admin")
    conn.commit()
    conn.close()
    append_usage_log("Add NGO", sess.get("name", "Admin"), "admin", req.name)
    return {
        "id": ngo_id,
        "name": req.name.strip(),
        "type": req.type.strip(),
        "location": req.location.strip(),
        "lat": req.lat,
        "lng": req.lng,
        "capacity_kg": req.capacity_kg,
        "accepted_types": req.accepted_types.strip(),
        "operating_hours": req.operating_hours.strip(),
        "verified": 1 if req.verified else 0,
        "meals_served_total": 0,
        "rating": 5.0,
        "phone": req.phone.strip(),
    }


@app.delete("/api/admin/ngos/{ngo_id}")
def delete_ngo(ngo_id: str, request: Request):
    sess, _ = _require_admin(request)
    conn = get_conn()
    conn.execute("DELETE FROM ngos WHERE id = ?", (ngo_id,))
    log_activity(conn, f"Admin ({sess.get('name', 'Admin')})", f"Removed NGO partner {ngo_id}", "admin")
    conn.commit()
    conn.close()
    return {"ok": True}


@app.delete("/api/admin/inventory/{item_id}")
def delete_inventory(item_id: str, request: Request):
    sess, _ = _require_admin(request)
    conn = get_conn()
    conn.execute("DELETE FROM inventory WHERE id = ?", (item_id,))
    log_activity(conn, f"Admin ({sess.get('name', 'Admin')})", f"Removed inventory item {item_id}", "admin")
    conn.commit()
    conn.close()
    return {"ok": True}


@app.delete("/api/admin/surplus/{batch_id}")
def delete_surplus(batch_id: str, request: Request):
    sess, _ = _require_admin(request)
    conn = get_conn()
    conn.execute("DELETE FROM surplus_batches WHERE id = ?", (batch_id,))
    log_activity(conn, f"Admin ({sess.get('name', 'Admin')})", f"Removed surplus batch {batch_id}", "admin")
    conn.commit()
    conn.close()
    return {"ok": True}


@app.post("/api/admin/trends")
def upsert_trend(req: DailyTrendUpsert, request: Request):
    sess, _ = _require_admin(request)
    conn = get_conn()
    existing = conn.execute("SELECT date FROM daily_trends WHERE date = ?", (req.date.strip(),)).fetchone()
    if existing:
        conn.execute(
            "UPDATE daily_trends SET wasted_kg = ?, prevented_kg = ?, redistributed_kg = ? WHERE date = ?",
            (req.wasted_kg, req.prevented_kg, req.redistributed_kg, req.date.strip()),
        )
    else:
        conn.execute(
            "INSERT INTO daily_trends VALUES (?, ?, ?, ?)",
            (req.date.strip(), req.wasted_kg, req.prevented_kg, req.redistributed_kg),
        )
    log_activity(conn, f"Admin ({sess.get('name', 'Admin')})", f"Updated daily trend record for {req.date}", "admin")
    conn.commit()
    conn.close()
    return {"ok": True, "date": req.date.strip()}


# --- Auth, Google Sign-In, Admin Console, Saved Reports & AI Advisor ---


def get_request_session(request: Request, cfg: Optional[dict] = None) -> Optional[dict]:
    cfg = cfg or load_config()
    raw = request.cookies.get(COOKIE_NAME)
    if not raw:
        return None
    return verify_session_token(raw, cfg["session_secret"])


def set_session_cookie(request: Request, response: Response, payload: dict, cfg: dict) -> None:
    token = sign_session_token(payload, cfg["session_secret"])
    is_https = (
        request.headers.get("x-forwarded-proto", "").lower() == "https"
        or request.url.scheme == "https"
    )
    response.set_cookie(
        key=COOKIE_NAME,
        value=token,
        httponly=True,
        samesite="lax",
        secure=is_https,
        path="/",
        max_age=7 * 24 * 3600,
    )


def require_action_auth(request: Request) -> Optional[dict]:
    cfg = load_config()
    sess = get_request_session(request, cfg)
    if cfg.get("require_user_login") and not sess:
        raise HTTPException(
            status_code=401,
            detail="Sign in required. Please sign in with Google, User login, or Admin passcode.",
        )
    if not sess and not cfg.get("allow_guest_access", True):
        raise HTTPException(
            status_code=401,
            detail="Guest access is disabled by Admin. Please sign in first.",
        )
    return sess


class AdminSetupRequest(BaseModel):
    passcode: str
    adminEmail: Optional[str] = None


class AdminLoginRequest(BaseModel):
    passcode: str


class UserLoginRequest(BaseModel):
    name: str
    email: Optional[str] = None
    persona: str = "kitchen"  # "kitchen" | "ngo"


class GoogleLoginRequest(BaseModel):
    credential: str
    persona: str = "kitchen"


class AdminConfigUpdate(BaseModel):
    defaultProvider: Optional[str] = None
    defaultModel: Optional[str] = None
    googleClientId: Optional[str] = None
    adminEmailsText: Optional[str] = None
    adminEmails: Optional[list[str]] = None
    requireUserLogin: Optional[bool] = None
    allowGuestAccess: Optional[bool] = None
    apiKeys: Optional[dict[str, str]] = None
    clearKeys: Optional[dict[str, bool]] = None
    newAdminPasscode: Optional[str] = None


class VerifyKeyRequest(BaseModel):
    provider: str
    apiKey: Optional[str] = None


class SaveReportRequest(BaseModel):
    title: str
    author: Optional[str] = None
    summary: dict


class AdvisorRequest(BaseModel):
    question: str
    provider: Optional[str] = None
    model: Optional[str] = None


@app.get("/api/session")
def get_session(request: Request):
    cfg = load_config()
    sess = get_request_session(request, cfg)
    return build_public_session(sess, cfg)


@app.post("/api/auth/admin-setup")
def admin_setup(req: AdminSetupRequest, request: Request, response: Response):
    raise HTTPException(status_code=410, detail="Only Google Sign-In is enabled.")


@app.post("/api/auth/admin-login")
def admin_login(req: AdminLoginRequest, request: Request, response: Response):
    raise HTTPException(status_code=410, detail="Only Google Sign-In is enabled.")


@app.post("/api/auth/user-login")
def user_login(req: UserLoginRequest, request: Request, response: Response):
    raise HTTPException(status_code=410, detail="Only Google Sign-In is enabled.")


@app.post("/api/auth/google")
def google_login(req: GoogleLoginRequest, request: Request, response: Response):
    cfg = load_config()
    if not req.credential.strip():
        raise HTTPException(status_code=400, detail="Missing Google credential token.")
    try:
        profile = verify_google_id_token(req.credential.strip(), cfg.get("google_client_id", ""))
    except ValueError as exc:
        raise HTTPException(status_code=401, detail=str(exc)) from exc

    is_admin = profile["email"] in cfg.get("admin_emails", [])
    role = "admin" if is_admin else "user"
    persona = "admin" if is_admin else (req.persona if req.persona in ("kitchen", "ngo") else "kitchen")
    payload = {
        "role": role,
        "name": profile["name"],
        "email": profile["email"],
        "picture": profile["picture"],
        "persona": persona,
        "auth_provider": "google",
        "exp": datetime.now(timezone.utc).timestamp() + 7 * 24 * 3600,
    }
    set_session_cookie(request, response, payload, cfg)
    append_usage_log(
        "Google Sign-In",
        f"{profile['name']} ({profile['email']})",
        role,
        f"Signed in via Google ({persona})",
    )
    return build_public_session(payload, cfg)


@app.post("/api/auth/logout")
def logout(response: Response):
    cfg = load_config()
    response.delete_cookie(COOKIE_NAME, path="/")
    return build_public_session(None, cfg)


def _require_admin(request: Request) -> tuple[dict, dict]:
    cfg = load_config()
    sess = get_request_session(request, cfg)
    if not sess or sess.get("role") != "admin":
        raise HTTPException(status_code=403, detail="Admin access required.")
    return sess, cfg


@app.get("/api/admin/config")
def get_admin_config(request: Request):
    _, cfg = _require_admin(request)
    keys = cfg.get("api_keys", {})
    return {
        "defaultProvider": cfg.get("default_provider", "gemini"),
        "defaultModel": cfg.get("default_model", "gemini-3.5-flash-lite"),
        "googleClientId": cfg.get("google_client_id", ""),
        "adminEmails": cfg.get("admin_emails", []),
        "requireUserLogin": bool(cfg.get("require_user_login", False)),
        "allowGuestAccess": bool(cfg.get("allow_guest_access", True)),
        "keys": {
            p: {"configured": bool(keys.get(p)), "masked": mask_secret(keys.get(p, ""))}
            for p in ("gemini", "groq", "openrouter")
        },
        "usageLog": cfg.get("usage_log", []),
        "providerModels": PROVIDER_MODELS,
    }


@app.post("/api/admin/config")
def update_admin_config(req: AdminConfigUpdate, request: Request):
    sess, cfg = _require_admin(request)
    if req.defaultProvider in ("gemini", "groq", "openrouter"):
        cfg["default_provider"] = req.defaultProvider
    if req.defaultModel and req.defaultModel.strip():
        cfg["default_model"] = req.defaultModel.strip()
    if req.googleClientId is not None:
        cfg["google_client_id"] = req.googleClientId.strip()
    if req.adminEmails is not None:
        cfg["admin_emails"] = [e.strip().lower() for e in req.adminEmails if e.strip()]
    elif req.adminEmailsText is not None:
        raw_parts = req.adminEmailsText.replace(",", " ").replace(";", " ").split()
        cfg["admin_emails"] = [e.strip().lower() for e in raw_parts if "@" in e]
    if req.requireUserLogin is not None:
        cfg["require_user_login"] = req.requireUserLogin
    if req.allowGuestAccess is not None:
        cfg["allow_guest_access"] = req.allowGuestAccess

    for p in ("gemini", "groq", "openrouter"):
        if req.clearKeys and req.clearKeys.get(p):
            cfg["api_keys"][p] = ""
        elif req.apiKeys and isinstance(req.apiKeys.get(p), str) and req.apiKeys[p].strip():
            cfg["api_keys"][p] = req.apiKeys[p].strip()

    if req.newAdminPasscode and req.newAdminPasscode.strip():
        if len(req.newAdminPasscode.strip()) < 6:
            raise HTTPException(status_code=400, detail="New admin passcode must be at least 6 characters.")
        cfg["admin_pass_hash"] = hash_password(req.newAdminPasscode.strip())

    save_config(cfg)
    append_usage_log("Admin Config", sess.get("email") or "Admin", "admin", "Updated Admin keys / Google Sign-In / policies")
    keys = cfg["api_keys"]
    return {
        "ok": True,
        "publicSession": build_public_session(sess, cfg),
        "keys": {
            p: {"configured": bool(keys.get(p)), "masked": mask_secret(keys.get(p, ""))}
            for p in ("gemini", "groq", "openrouter")
        },
    }


@app.post("/api/admin/verify-key")
def admin_verify_key(req: VerifyKeyRequest, request: Request):
    _, cfg = _require_admin(request)
    key = (req.apiKey or "").strip() or cfg.get("api_keys", {}).get(req.provider, "")
    return verify_provider_key(req.provider, key)


@app.get("/api/reports")
def list_reports():
    return load_saved_reports()


@app.post("/api/reports")
def create_report(req: SaveReportRequest, request: Request):
    sess = require_action_auth(request)
    reports = load_saved_reports()
    report = {
        "id": f"REP-{secrets.token_hex(3).upper()}",
        "title": req.title.strip()[:120] or "Ecosystem Snapshot",
        "author": (sess.get("name") if sess else req.author) or "Guest",
        "role": sess.get("role", "guest") if sess else "guest",
        "created_at": datetime.now(timezone.utc).isoformat(),
        "summary": req.summary,
    }
    reports.insert(0, report)
    save_saved_reports(reports)
    append_usage_log("Saved Report", report["author"], report["role"], report["title"])
    return report


@app.delete("/api/reports/{report_id}")
def delete_report(report_id: str, request: Request):
    require_action_auth(request)
    reports = [r for r in load_saved_reports() if r.get("id") != report_id]
    save_saved_reports(reports)
    return {"ok": True}


@app.post("/api/advisor")
def advisor_endpoint(req: AdvisorRequest, request: Request):
    sess = require_action_auth(request)
    cfg = load_config()
    dash = get_dashboard()
    inv = get_inventory()
    surp = get_surplus()
    ctx = {
        "kpis": dash["kpis"],
        "pending_verification": len([s for s in surp if s["safety_status"] == "Pending Verification"]),
        "available_for_ngo": len([s for s in surp if s["redistribution_status"] == "Available"]),
        "expiring_items": [i["item_name"] for i in inv if i["days_until_expiry"] <= 2],
    }
    res = ask_operations_advisor(
        req.question,
        ctx,
        cfg,
        requested_provider=req.provider,
        requested_model=req.model,
    )
    actor = sess.get("name", "Guest") if sess else "Guest"
    role = sess.get("role", "guest") if sess else "guest"
    append_usage_log("AI Advisor", actor, role, req.question[:90], res.get("mode"))
    return res


if FRONTEND_DIST.exists():
    app.mount("/", StaticFiles(directory=str(FRONTEND_DIST), html=True), name="frontend")
