import re
from typing import Literal

from bson import ObjectId
from bson.errors import InvalidId
from fastapi import APIRouter, Depends, HTTPException, Query
from pymongo.database import Database

from auth.deps import get_current_user
from database import get_db
from schemas.prediction import NoteUpdate, PredictionPage, PredictionRecord, record_to_out

router = APIRouter(prefix="/history", tags=["History"])


def _owned_record(db: Database, prediction_id: str, user: dict) -> dict:
    """Find a record that belongs to the current user. 404 for both 'missing' and
    'someone else's' so users cannot probe for other people's IDs."""
    try:
        oid = ObjectId(prediction_id)
    except InvalidId:
        raise HTTPException(404, "Prediction not found")
    doc = db.predictions.find_one({"_id": oid, "user_id": user["_id"]})
    if not doc:
        raise HTTPException(404, "Prediction not found")
    return doc


@router.get("", response_model=PredictionPage)
def list_history(
    q: str = "",
    outcome: Literal["all", "Purchase", "No Purchase"] = "all",
    page: int = Query(1, ge=1),
    page_size: int = Query(10, ge=1, le=100),
    user: dict = Depends(get_current_user),
    db: Database = Depends(get_db),
):
    query: dict = {"user_id": user["_id"]}
    if outcome != "all":
        query["prediction"] = outcome
    if q.strip():
        pattern = {"$regex": re.escape(q.strip()), "$options": "i"}
        ors = [{"input_features.VisitorType": pattern}, {"input_features.Month": pattern},
               {"note": pattern}, {"prediction": pattern}]
        if re.fullmatch(r"[0-9a-fA-F]{1,24}", q.strip()) and len(q.strip()) == 24:
            ors.append({"_id": ObjectId(q.strip())})
        query["$or"] = ors
    total = db.predictions.count_documents(query)
    cursor = db.predictions.find(query).sort("created_at", -1).skip((page - 1) * page_size).limit(page_size)
    return PredictionPage(items=[record_to_out(d) for d in cursor], total=total, page=page, page_size=page_size)


@router.get("/summary")
def summary(user: dict = Depends(get_current_user), db: Database = Depends(get_db)):
    base = {"user_id": user["_id"]}
    recent = db.predictions.find(base).sort("created_at", -1).limit(5)
    return {
        "total": db.predictions.count_documents(base),
        "purchase": db.predictions.count_documents({**base, "prediction": "Purchase"}),
        "no_purchase": db.predictions.count_documents({**base, "prediction": "No Purchase"}),
        "recent": [record_to_out(d) for d in recent],
    }


@router.get("/{prediction_id}", response_model=PredictionRecord)
def get_one(prediction_id: str, user: dict = Depends(get_current_user), db: Database = Depends(get_db)):
    return record_to_out(_owned_record(db, prediction_id, user))


@router.put("/{prediction_id}", response_model=PredictionRecord)
def update_note(prediction_id: str, body: NoteUpdate, user: dict = Depends(get_current_user),
                db: Database = Depends(get_db)):
    """Only the note can be edited - the model's prediction itself must stay untouched."""
    doc = _owned_record(db, prediction_id, user)
    db.predictions.update_one({"_id": doc["_id"]}, {"$set": {"note": body.note.strip()}})
    doc["note"] = body.note.strip()
    return record_to_out(doc)


@router.delete("/{prediction_id}", status_code=204)
def delete_one(prediction_id: str, user: dict = Depends(get_current_user), db: Database = Depends(get_db)):
    doc = _owned_record(db, prediction_id, user)
    db.predictions.delete_one({"_id": doc["_id"]})
