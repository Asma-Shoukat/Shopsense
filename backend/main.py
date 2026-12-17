"""ShopSense API entry point.   Start with:  uvicorn main:app --reload"""
from contextlib import asynccontextmanager
from datetime import datetime, timezone

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

import config
from auth.security import hash_password
from database import get_db, init_db
from routes import admin, auth, history, metrics, predict
from services.model_service import model_service, sync_metrics_to_db


@asynccontextmanager
async def lifespan(app: FastAPI):
    db = app.dependency_overrides.get(get_db, get_db)()
    try:
        init_db(db)
        if config.ADMIN_EMAIL and config.ADMIN_PASSWORD and not db.users.find_one({"email": config.ADMIN_EMAIL.lower()}):
            db.users.insert_one({
                "name": config.ADMIN_NAME, "email": config.ADMIN_EMAIL.lower(),
                "hashed_password": hash_password(config.ADMIN_PASSWORD),
                "role": "admin", "created_at": datetime.now(timezone.utc),
            })
            print(f"[startup] Admin account created: {config.ADMIN_EMAIL}")
        if model_service.load():
            sync_metrics_to_db(db)
            print(f"[startup] Model loaded: {model_service.model_name}")
        else:
            print("[startup] WARNING: no trained model found. Run: python -m pipeline.run_all")
    except Exception as e:  # noqa: BLE001
        print(f"[startup] WARNING: could not reach MongoDB ({e}). Is it running?")
    yield


app = FastAPI(title="ShopSense API", version="1.0.0",
              description="AI-powered online shopping purchase intention predictor", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=config.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "DELETE"],
    allow_headers=["Authorization", "Content-Type"],
)

for r in (auth.router, predict.router, history.router, metrics.router, admin.router):
    app.include_router(r)


@app.get("/", tags=["Health"])
def root():
    return {"app": "ShopSense API", "model_ready": model_service.is_ready, "docs": "/docs"}
