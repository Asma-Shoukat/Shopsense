from fastapi import APIRouter, Depends, HTTPException
from pymongo.database import Database

from auth.deps import get_current_user
from database import get_db
from services.model_service import get_metrics, model_service

router = APIRouter(tags=["Metrics"])


@router.get("/metrics")
def metrics(user: dict = Depends(get_current_user), db: Database = Depends(get_db)):
    data = get_metrics(db)
    if not data:
        raise HTTPException(404, "No metrics yet. Run: python -m pipeline.run_all")
    return data


@router.get("/metrics/model")
def model_details(user: dict = Depends(get_current_user)):
    if not model_service.is_ready:
        raise HTTPException(404, "Model is not trained yet")
    return model_service.info


@router.get("/public/leaderboard")
def leaderboard(db: Database = Depends(get_db)):
    """Public (no login) model leaderboard - used by the ISR page in the frontend."""
    data = get_metrics(db)
    if not data:
        raise HTTPException(404, "No metrics yet")
    ranked = sorted(data["models"], key=lambda m: m["roc_auc"], reverse=True)
    return {
        "generated_at": data["generated_at"],
        "best_model": data["best_model"],
        "test_rows": data["test_rows"],
        "models": [{k: m[k] for k in ("model_name", "display_name", "accuracy", "precision",
                                      "recall", "f1_score", "roc_auc")} for m in ranked],
        "dataset": "UCI Online Shoppers Purchasing Intention (12,330 sessions)",
        "total_predictions_made": db.predictions.count_documents({}),
    }
