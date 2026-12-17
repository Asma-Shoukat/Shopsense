"""Test fixtures.

IMPORTANT: the real project trains on the REAL UCI dataset (see scripts/download_dataset.py).
These tests use a small SYNTHETIC dataset with the same columns, only so the code can be
tested automatically without the real CSV. It is never used for the real model.
"""
import numpy as np
import pandas as pd
import pytest
import mongomock
from fastapi.testclient import TestClient

import config


def make_synthetic_sessions(n: int = 1500, seed: int = 0) -> pd.DataFrame:
    rng = np.random.default_rng(seed)
    page_values = np.where(rng.random(n) < 0.25, rng.gamma(2, 10, n), 0.0)
    exit_rates = rng.beta(1.2, 25, n)
    prob = 1 / (1 + np.exp(-(-2.6 + 0.09 * page_values - 15 * exit_rates)))
    revenue = rng.random(n) < prob
    df = pd.DataFrame({
        "Administrative": rng.poisson(2, n),
        "Administrative_Duration": rng.gamma(2, 30, n).round(1),
        "Informational": rng.poisson(0.5, n),
        "Informational_Duration": rng.gamma(1, 20, n).round(1),
        "ProductRelated": rng.poisson(30, n) + 1,
        "ProductRelated_Duration": rng.gamma(2, 600, n).round(1),
        "BounceRates": rng.beta(1, 40, n).round(4),
        "ExitRates": exit_rates.round(4),
        "PageValues": page_values.round(2),
        "SpecialDay": rng.choice([0, 0.2, 0.4, 0.6, 0.8, 1.0], n, p=[.9, .02, .02, .02, .02, .02]),
        "Month": rng.choice(["Feb", "Mar", "May", "June", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"], n),
        "OperatingSystems": rng.integers(1, 9, n),
        "Browser": rng.integers(1, 14, n),
        "Region": rng.integers(1, 10, n),
        "TrafficType": rng.integers(1, 21, n),
        "VisitorType": rng.choice(["Returning_Visitor", "New_Visitor", "Other"], n, p=[.85, .13, .02]),
        "Weekend": rng.random(n) < 0.23,
        "Revenue": revenue,
    })
    return df


SAMPLE_SESSION = {
    "Administrative": 2, "Administrative_Duration": 60.0, "Informational": 1,
    "Informational_Duration": 30.0, "ProductRelated": 40, "ProductRelated_Duration": 1500.0,
    "BounceRates": 0.005, "ExitRates": 0.01, "PageValues": 35.0, "SpecialDay": 0.0,
    "Month": "Nov", "OperatingSystems": 2, "Browser": 2, "Region": 1, "TrafficType": 2,
    "VisitorType": "Returning_Visitor", "Weekend": False,
}


@pytest.fixture(scope="session")
def trained_dirs(tmp_path_factory):
    """Run the whole pipeline once on synthetic data in a temp folder."""
    from pipeline.run_all import run_pipeline
    root = tmp_path_factory.mktemp("shopsense")
    raw = root / "raw.csv"
    make_synthetic_sessions().to_csv(raw, index=False)
    processed, models = root / "processed", root / "models"
    metrics = run_pipeline(raw, processed, models, verbose=False)
    return {"raw": raw, "processed": processed, "models": models, "metrics": metrics}


@pytest.fixture()
def client(trained_dirs, monkeypatch):
    monkeypatch.setattr(config, "MODEL_DIR", trained_dirs["models"])
    from database import get_db
    from main import app
    from services.model_service import model_service, sync_metrics_to_db
    db = mongomock.MongoClient()["shopsense_test"]
    app.dependency_overrides[get_db] = lambda: db
    model_service.load()
    sync_metrics_to_db(db)
    with TestClient(app) as c:
        c.db = db
        yield c
    app.dependency_overrides.clear()


def register_and_login(client, email="a@test.com", password="Password1", name="Alice"):
    client.post("/auth/register", json={"name": name, "email": email, "password": password})
    r = client.post("/auth/login", data={"username": email, "password": password})
    return {"Authorization": f"Bearer {r.json()['access_token']}"}
