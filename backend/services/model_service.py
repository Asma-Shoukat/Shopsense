"""Loads the trained model + preprocessor and makes predictions.
The probability always comes from model.predict_proba - nothing is hardcoded."""
import json
from datetime import datetime, timezone

import joblib
import pandas as pd

import config
from pipeline.features import prepare_frame


class ModelService:
    def __init__(self) -> None:
        self.model = None
        self.preprocessor = None
        self.info: dict = {}

    @property
    def is_ready(self) -> bool:
        return self.model is not None and self.preprocessor is not None

    def load(self) -> bool:
        """Load files from saved_models/. Returns False if they do not exist yet."""
        model_path = config.MODEL_DIR / "model.joblib"
        prep_path = config.MODEL_DIR / "preprocessor.joblib"
        info_path = config.MODEL_DIR / "model_info.json"
        if not (model_path.exists() and prep_path.exists()):
            self.model, self.preprocessor, self.info = None, None, {}
            return False
        self.model = joblib.load(model_path)
        self.preprocessor = joblib.load(prep_path)
        self.info = json.loads(info_path.read_text()) if info_path.exists() else {}
        return True

    @property
    def model_name(self) -> str:
        return self.info.get("best_model_display_name", type(self.model).__name__)

    def predict(self, features: dict) -> tuple[str, float]:
        if not self.is_ready:
            raise RuntimeError("Model is not loaded. Run the pipeline first.")
        frame = prepare_frame(pd.DataFrame([features]))
        X = self.preprocessor.transform(frame)
        proba = float(self.model.predict_proba(X)[0][1])  # probability of Purchase
        return ("Purchase" if proba >= 0.5 else "No Purchase"), proba


model_service = ModelService()


# ---------- metrics helpers ----------
def read_metrics_file() -> dict | None:
    path = config.MODEL_DIR / "metrics.json"
    return json.loads(path.read_text()) if path.exists() else None


def sync_metrics_to_db(db) -> None:
    """Copy metrics.json into the MongoDB 'metrics' collection."""
    data = read_metrics_file()
    if not data:
        return
    now = datetime.now(timezone.utc)
    for m in data["models"]:
        doc = {**m, "is_best": m["model_name"] == data["best_model"],
               "test_rows": data["test_rows"], "updated_at": now}
        db.metrics.update_one({"model_name": m["model_name"]}, {"$set": doc}, upsert=True)


def get_metrics(db) -> dict | None:
    """Metrics for the API: from MongoDB (synced from the trained model), else from the file."""
    docs = list(db.metrics.find({}, {"_id": 0}))
    file_data = read_metrics_file()
    if docs and file_data:
        names = {d["model_name"] for d in docs}
        if names == {m["model_name"] for m in file_data["models"]}:
            for d in docs:
                d["updated_at"] = d["updated_at"].isoformat() if hasattr(d["updated_at"], "isoformat") else d["updated_at"]
            return {"best_model": file_data["best_model"], "generated_at": file_data["generated_at"],
                    "test_rows": file_data["test_rows"],
                    "test_purchase_rate": file_data.get("test_purchase_rate"), "models": docs}
    return file_data
