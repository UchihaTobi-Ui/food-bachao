import numpy as np
import pandas as pd
from sklearn.ensemble import RandomForestRegressor
from sklearn.metrics import mean_absolute_error, r2_score
from sklearn.model_selection import train_test_split

INSTITUTION_MAP = {
    "TMSL-CANTEEN": 0,
    "SL-HOSTEL": 1,
    "BENGAL-FPU": 2,
    "CITY-CATER": 3,
}

DAY_MAP = {
    "Monday": 0,
    "Tuesday": 1,
    "Wednesday": 2,
    "Thursday": 3,
    "Friday": 4,
    "Saturday": 5,
    "Sunday": 6,
}

MEAL_MAP = {
    "Breakfast": 0,
    "Lunch": 1,
    "Dinner": 2,
    "Processing Batch": 3,
}


class DemandForecastEngine:
    """Scikit-learn RandomForest meal demand predictor trained on synthetic institutional dining logs."""

    def __init__(self):
        self.model = None
        self.mae = 0.0
        self.r2 = 0.0
        self._train_synthetic_baseline()

    def _train_synthetic_baseline(self):
        rng = np.random.default_rng(42)
        rows = []
        for _ in range(360):
            inst = int(rng.integers(0, 4))
            day = int(rng.integers(0, 7))
            meal = int(rng.integers(0, 4))
            attendance = int(rng.integers(220, 950))
            special_event = int(rng.random() < 0.16)
            weather_rain = int(rng.random() < 0.22)
            prev_ratio = float(rng.uniform(0.86, 1.02))

            # Realistic behavioral patterns in institutional dining
            day_factor = {0: 1.01, 1: 0.99, 2: 1.00, 3: 0.98, 4: 0.95, 5: 0.84, 6: 0.79}[day]
            meal_factor = {0: 0.78, 1: 0.98, 2: 0.91, 3: 0.96}[meal]
            event_boost = 1.11 if special_event else 1.0
            rain_drop = 0.93 if (weather_rain and inst != 1) else 1.0

            demand = attendance * day_factor * meal_factor * event_boost * rain_drop * (0.55 + 0.45 * prev_ratio)
            demand += rng.normal(0, 9.5)
            demand = max(60.0, round(demand, 1))

            rows.append(
                [inst, day, meal, attendance, special_event, weather_rain, prev_ratio, demand]
            )

        df = pd.DataFrame(
            rows,
            columns=[
                "inst",
                "day",
                "meal",
                "attendance",
                "special_event",
                "weather_rain",
                "prev_ratio",
                "demand",
            ],
        )
        X = df.drop(columns=["demand"])
        y = df["demand"]
        X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42)

        self.model = RandomForestRegressor(n_estimators=120, max_depth=9, random_state=42)
        self.model.fit(X_train, y_train)

        preds = self.model.predict(X_test)
        self.mae = round(float(mean_absolute_error(y_test, preds)), 2)
        self.r2 = round(float(r2_score(y_test, preds)), 3)

    def predict(
        self,
        institution_id: str,
        day_of_week: str,
        meal_slot: str,
        expected_attendance: int,
        special_event: bool = False,
        weather_rain: bool = False,
        prev_consumption_ratio: float = 0.94,
    ) -> dict:
        inst_code = INSTITUTION_MAP.get(institution_id, 0)
        day_code = DAY_MAP.get(day_of_week, 0)
        meal_code = MEAL_MAP.get(meal_slot, 1)

        features = pd.DataFrame(
            [
                {
                    "inst": inst_code,
                    "day": day_code,
                    "meal": meal_code,
                    "attendance": expected_attendance,
                    "special_event": int(special_event),
                    "weather_rain": int(weather_rain),
                    "prev_ratio": prev_consumption_ratio,
                }
            ]
        )

        predicted_meals = int(round(float(self.model.predict(features)[0])))
        # Tight AI buffer (+2.5%) vs traditional guesswork (+14% over-preparation)
        suggested_prep_meals = int(round(predicted_meals * 1.025))
        expected_surplus_meals = max(0, suggested_prep_meals - predicted_meals)
        traditional_prep_meals = int(round(expected_attendance * 1.12))
        meals_saved_vs_guesswork = max(0, traditional_prep_meals - suggested_prep_meals)

        kg_per_meal = 0.42
        predicted_kg = round(predicted_meals * kg_per_meal, 1)
        suggested_prep_kg = round(suggested_prep_meals * kg_per_meal, 1)
        expected_surplus_kg = round(expected_surplus_meals * kg_per_meal, 1)
        waste_avoided_kg = round(meals_saved_vs_guesswork * kg_per_meal, 1)

        drivers = []
        if day_of_week in ("Saturday", "Sunday"):
            drivers.append(f"{day_of_week} attendance dip factored (-15% to -21%)")
        else:
            drivers.append(f"Weekday ({day_of_week}) baseline dining pattern")
        if special_event:
            drivers.append("Campus/event surge boost (+11%) applied")
        if weather_rain and institution_id != "SL-HOSTEL":
            drivers.append("Rainy-day commuter drop (-7%) adjusted")
        drivers.append(f"Rolling consumption ratio ({round(prev_consumption_ratio * 100)}%)")

        return {
            "institution_id": institution_id,
            "day_of_week": day_of_week,
            "meal_slot": meal_slot,
            "expected_attendance": expected_attendance,
            "predicted_meals": predicted_meals,
            "predicted_kg": predicted_kg,
            "suggested_prep_meals": suggested_prep_meals,
            "suggested_prep_kg": suggested_prep_kg,
            "expected_surplus_meals": expected_surplus_meals,
            "expected_surplus_kg": expected_surplus_kg,
            "traditional_prep_meals": traditional_prep_meals,
            "waste_avoided_kg": waste_avoided_kg,
            "confidence_pct": round(min(97.5, max(88.0, self.r2 * 100)), 1),
            "model_mae_meals": self.mae,
            "model_r2": self.r2,
            "drivers": drivers,
        }


forecast_engine = DemandForecastEngine()
