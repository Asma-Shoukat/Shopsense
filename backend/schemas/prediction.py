from datetime import datetime
from typing import Literal

from pydantic import BaseModel, Field

MonthName = Literal["Feb", "Mar", "May", "June", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]
VisitorTypeName = Literal["Returning_Visitor", "New_Visitor", "Other"]


class VisitorSession(BaseModel):
    """One browsing session - the same 17 input features as the UCI dataset."""

    Administrative: int = Field(ge=0, le=100)
    Administrative_Duration: float = Field(ge=0, le=100000)
    Informational: int = Field(ge=0, le=100)
    Informational_Duration: float = Field(ge=0, le=100000)
    ProductRelated: int = Field(ge=0, le=2000)
    ProductRelated_Duration: float = Field(ge=0, le=500000)
    BounceRates: float = Field(ge=0, le=1)
    ExitRates: float = Field(ge=0, le=1)
    PageValues: float = Field(ge=0, le=1000)
    SpecialDay: float = Field(ge=0, le=1)
    Month: MonthName
    OperatingSystems: int = Field(ge=1, le=20)
    Browser: int = Field(ge=1, le=20)
    Region: int = Field(ge=1, le=20)
    TrafficType: int = Field(ge=1, le=30)
    VisitorType: VisitorTypeName
    Weekend: bool


class PredictionResult(BaseModel):
    prediction: Literal["Purchase", "No Purchase"]
    probability: float  # probability of PURCHASE, 0..1
    model_name: str


class PredictionRecord(PredictionResult):
    id: str
    user_id: str
    input_features: dict
    note: str = ""
    created_at: datetime


class PredictionPage(BaseModel):
    items: list[PredictionRecord]
    total: int
    page: int
    page_size: int


class NoteUpdate(BaseModel):
    note: str = Field(max_length=300)


def record_to_out(doc: dict) -> PredictionRecord:
    return PredictionRecord(
        id=str(doc["_id"]),
        user_id=str(doc["user_id"]),
        input_features=doc["input_features"],
        prediction=doc["prediction"],
        probability=doc["probability"],
        model_name=doc["model_name"],
        note=doc.get("note", ""),
        created_at=doc["created_at"],
    )
