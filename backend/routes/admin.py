from bson import ObjectId
from bson.errors import InvalidId
from fastapi import APIRouter, Depends, HTTPException, Query
from pymongo.database import Database

from auth.deps import require_admin
from database import get_db
from schemas.user import RoleUpdate, UserOut, user_to_out
from services.model_service import model_service, sync_metrics_to_db

router = APIRouter(prefix="/admin", tags=["Admin"], dependencies=[Depends(require_admin)])


def _oid(value: str) -> ObjectId:
    try:
        return ObjectId(value)
    except InvalidId:
        raise HTTPException(404, "Not found")


@router.get("/users")
def list_users(db: Database = Depends(get_db)):
    counts = {str(r["_id"]): r["n"] for r in db.predictions.aggregate(
        [{"$group": {"_id": "$user_id", "n": {"$sum": 1}}}])}
    users = []
    for u in db.users.find().sort("created_at", -1):
        out = user_to_out(u).model_dump()
        out["prediction_count"] = counts.get(str(u["_id"]), 0)
        users.append(out)
    return {"items": users, "total": len(users)}


@router.put("/users/{user_id}/role", response_model=UserOut)
def change_role(user_id: str, body: RoleUpdate, admin: dict = Depends(require_admin), db: Database = Depends(get_db)):
    oid = _oid(user_id)
    if oid == admin["_id"]:
        raise HTTPException(400, "You cannot change your own role")
    user = db.users.find_one_and_update({"_id": oid}, {"$set": {"role": body.role}}, return_document=True)
    if not user:
        raise HTTPException(404, "User not found")
    return user_to_out(user)


@router.delete("/users/{user_id}", status_code=204)
def delete_user(user_id: str, admin: dict = Depends(require_admin), db: Database = Depends(get_db)):
    oid = _oid(user_id)
    if oid == admin["_id"]:
        raise HTTPException(400, "You cannot delete your own account")
    if not db.users.find_one({"_id": oid}):
        raise HTTPException(404, "User not found")
    db.predictions.delete_many({"user_id": oid})
    db.users.delete_one({"_id": oid})


@router.get("/predictions")
def all_predictions(page: int = Query(1, ge=1), page_size: int = Query(15, ge=1, le=100),
                    db: Database = Depends(get_db)):
    total = db.predictions.count_documents({})
    docs = list(db.predictions.find().sort("created_at", -1).skip((page - 1) * page_size).limit(page_size))
    emails = {u["_id"]: u["email"] for u in db.users.find({"_id": {"$in": list({d["user_id"] for d in docs})}})}
    items = [{
        "id": str(d["_id"]), "user_email": emails.get(d["user_id"], "(deleted user)"),
        "prediction": d["prediction"], "probability": d["probability"], "model_name": d["model_name"],
        "visitor_type": d["input_features"].get("VisitorType"), "created_at": d["created_at"],
    } for d in docs]
    return {"items": items, "total": total, "page": page, "page_size": page_size}


@router.get("/stats")
def stats(db: Database = Depends(get_db)):
    return {
        "users": db.users.count_documents({}),
        "admins": db.users.count_documents({"role": "admin"}),
        "predictions": db.predictions.count_documents({}),
        "purchase": db.predictions.count_documents({"prediction": "Purchase"}),
        "no_purchase": db.predictions.count_documents({"prediction": "No Purchase"}),
        "model_ready": model_service.is_ready,
        "model_info": model_service.info,
    }


@router.post("/reload-model")
def reload_model(db: Database = Depends(get_db)):
    if not model_service.load():
        raise HTTPException(404, "No trained model files found in saved_models/")
    sync_metrics_to_db(db)
    return {"message": "Model reloaded", "model": model_service.model_name}


@router.post("/retrain")
def retrain(db: Database = Depends(get_db)):
    """Re-runs the whole pipeline on the dataset already stored on the server (admin only)."""
    from pipeline.run_all import run_pipeline
    try:
        run_pipeline(verbose=False)
    except FileNotFoundError as e:
        raise HTTPException(400, str(e))
    model_service.load()
    db.metrics.delete_many({})
    sync_metrics_to_db(db)
    return {"message": "Model retrained and reloaded", "model": model_service.model_name}
