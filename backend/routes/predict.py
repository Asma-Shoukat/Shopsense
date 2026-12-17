from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, status
from pymongo.database import Database

from auth.deps import get_current_user
from database import get_db
from schemas.prediction import PredictionRecord, VisitorSession, record_to_out
from services.model_service import model_service

router = APIRouter(tags=["Prediction"])


@router.post("/predict", response_model=PredictionRecord)
def predict(session: VisitorSession, user: dict = Depends(get_current_user), db: Database = Depends(get_db)):
    if not model_service.is_ready:
        raise HTTPException(status.HTTP_503_SERVICE_UNAVAILABLE,
                            "The model is not trained yet. Run: python -m pipeline.run_all")
    features = session.model_dump()
    label, probability = model_service.predict(features)
    doc = {
        "user_id": user["_id"],
        "input_features": features,
        "prediction": label,
        "probability": round(probability, 4),
        "model_name": model_service.model_name,
        "note": "",
        "created_at": datetime.now(timezone.utc),
    }
    doc["_id"] = db.predictions.insert_one(doc).inserted_id
    return record_to_out(doc)
