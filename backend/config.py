"""Central configuration. Values come from environment variables / the .env file."""
import os
from pathlib import Path

from dotenv import load_dotenv

BASE_DIR = Path(__file__).resolve().parent
load_dotenv(BASE_DIR / ".env")

# ---- Paths (can be overridden with env vars, which the unit tests use) ----
RAW_CSV_PATH = Path(os.getenv("SHOPSENSE_RAW_CSV", BASE_DIR / "data" / "raw" / "online_shoppers_intention.csv"))
PROCESSED_DIR = Path(os.getenv("SHOPSENSE_PROCESSED_DIR", BASE_DIR / "data" / "processed"))
MODEL_DIR = Path(os.getenv("SHOPSENSE_MODEL_DIR", BASE_DIR / "saved_models"))

# ---- Database ----
MONGO_URI = os.getenv("MONGO_URI", "mongodb://localhost:27017")
MONGO_DB_NAME = os.getenv("MONGO_DB_NAME", "shopsense")

# ---- Security ----
SECRET_KEY = os.getenv("SECRET_KEY", "dev-only-secret-change-me")
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = int(os.getenv("ACCESS_TOKEN_EXPIRE_MINUTES", "60"))
CORS_ORIGINS = [o.strip() for o in os.getenv("CORS_ORIGINS", "http://localhost:3000,http://127.0.0.1:3000").split(",") if o.strip()]

# ---- Optional seeded admin ----
ADMIN_NAME = os.getenv("ADMIN_NAME", "ShopSense Admin")
ADMIN_EMAIL = os.getenv("ADMIN_EMAIL", "")
ADMIN_PASSWORD = os.getenv("ADMIN_PASSWORD", "")
