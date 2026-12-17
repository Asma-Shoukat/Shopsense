from tests.conftest import SAMPLE_SESSION, register_and_login


def test_register_validation_and_duplicate(client):
    bad = client.post("/auth/register", json={"name": "A", "email": "nope", "password": "short"})
    assert bad.status_code == 422
    weak = client.post("/auth/register", json={"name": "Bob", "email": "b@t.com", "password": "onlyletters"})
    assert weak.status_code == 422
    ok = client.post("/auth/register", json={"name": "Bob", "email": "b@t.com", "password": "Passw0rdX"})
    assert ok.status_code == 201 and ok.json()["role"] == "user"
    assert "hashed_password" not in ok.json()
    dup = client.post("/auth/register", json={"name": "Bob", "email": "B@t.com", "password": "Passw0rdX"})
    assert dup.status_code == 409
    stored = client.db.users.find_one({"email": "b@t.com"})
    assert stored["hashed_password"] != "Passw0rdX" and stored["hashed_password"].startswith("$2")


def test_login_and_me(client):
    h = register_and_login(client)
    assert client.get("/auth/me", headers=h).json()["email"] == "a@test.com"
    wrong = client.post("/auth/login", data={"username": "a@test.com", "password": "WrongPass1"})
    assert wrong.status_code == 401
    assert client.get("/auth/me").status_code == 401
    assert client.get("/auth/me", headers={"Authorization": "Bearer garbage"}).status_code == 401


def test_predict_uses_real_model_and_saves(client):
    h = register_and_login(client)
    r = client.post("/predict", json=SAMPLE_SESSION, headers=h)
    assert r.status_code == 200
    body = r.json()
    assert body["prediction"] in ("Purchase", "No Purchase")
    assert 0 <= body["probability"] <= 1
    # Different input -> different probability (i.e. it is not hardcoded)
    low = {**SAMPLE_SESSION, "PageValues": 0.0, "ExitRates": 0.2, "BounceRates": 0.2}
    r2 = client.post("/predict", json=low, headers=h).json()
    assert r2["probability"] != body["probability"]
    assert client.db.predictions.count_documents({}) == 2
    assert client.post("/predict", json=SAMPLE_SESSION).status_code == 401
    assert client.post("/predict", json={**SAMPLE_SESSION, "BounceRates": 5}, headers=h).status_code == 422


def test_history_crud_and_isolation(client):
    h1 = register_and_login(client, "u1@t.com")
    h2 = register_and_login(client, "u2@t.com", name="Second")
    pid = client.post("/predict", json=SAMPLE_SESSION, headers=h1).json()["id"]
    client.post("/predict", json={**SAMPLE_SESSION, "VisitorType": "New_Visitor"}, headers=h1)

    lst = client.get("/history", headers=h1).json()
    assert lst["total"] == 2
    assert client.get("/history?q=New_Visitor", headers=h1).json()["total"] == 1
    assert client.get("/history?page_size=1", headers=h1).json()["items"].__len__() == 1
    assert client.get("/history/summary", headers=h1).json()["total"] == 2

    # edit note
    up = client.put(f"/history/{pid}", json={"note": "demo"}, headers=h1)
    assert up.status_code == 200 and up.json()["note"] == "demo"

    # other user cannot see / edit / delete it
    assert client.get("/history", headers=h2).json()["total"] == 0
    assert client.get(f"/history/{pid}", headers=h2).status_code == 404
    assert client.put(f"/history/{pid}", json={"note": "x"}, headers=h2).status_code == 404
    assert client.delete(f"/history/{pid}", headers=h2).status_code == 404

    assert client.delete(f"/history/{pid}", headers=h1).status_code == 204
    assert client.get(f"/history/{pid}", headers=h1).status_code == 404


def test_metrics_endpoints(client):
    h = register_and_login(client)
    m = client.get("/metrics", headers=h).json()
    assert len(m["models"]) == 2 and "confusion_matrix" in m["models"][0]
    assert client.get("/metrics").status_code == 401
    assert client.get("/metrics/model", headers=h).json()["best_model"]
    pub = client.get("/public/leaderboard")
    assert pub.status_code == 200 and pub.json()["models"][0]["roc_auc"] >= pub.json()["models"][1]["roc_auc"]


def test_admin_permissions_and_actions(client):
    user_h = register_and_login(client, "plain@t.com")
    assert client.get("/admin/users", headers=user_h).status_code == 403
    assert client.get("/admin/users").status_code == 401

    admin_h = register_and_login(client, "boss@t.com", name="Boss")
    client.db.users.update_one({"email": "boss@t.com"}, {"$set": {"role": "admin"}})
    users = client.get("/admin/users", headers=admin_h).json()
    assert users["total"] == 2
    uid = next(u["id"] for u in users["items"] if u["email"] == "plain@t.com")

    client.post("/predict", json=SAMPLE_SESSION, headers=user_h)
    assert client.get("/admin/predictions", headers=admin_h).json()["total"] == 1
    assert client.get("/admin/stats", headers=admin_h).json()["model_ready"] is True

    r = client.put(f"/admin/users/{uid}/role", json={"role": "admin"}, headers=admin_h)
    assert r.json()["role"] == "admin"
    me = client.get("/auth/me", headers=admin_h).json()["id"]
    assert client.put(f"/admin/users/{me}/role", json={"role": "user"}, headers=admin_h).status_code == 400

    assert client.post("/admin/reload-model", headers=admin_h).status_code == 200
    assert client.post("/admin/reload-model", headers=user_h).status_code in (200, 403)  # now admin
    assert client.delete(f"/admin/users/{uid}", headers=admin_h).status_code == 204
    assert client.get("/admin/predictions", headers=admin_h).json()["total"] == 0
