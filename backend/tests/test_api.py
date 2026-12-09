import io
import os
import sys
import tempfile
from pathlib import Path

import pytest

_tmp = tempfile.mkdtemp()
os.environ["DATABASE_URL"] = f"sqlite:///{_tmp}/test.db"
os.environ["MEDIA_DIR"] = f"{_tmp}/media"
os.environ["MODEL_DIR"] = f"{_tmp}/no-model"
os.environ["ADMIN_EMAIL"] = "admin@test.com"
os.environ["ADMIN_PASSWORD"] = "AdminPass123"
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from fastapi.testclient import TestClient
from PIL import Image, ImageDraw

from app.main import app


def fake_fundus(color=(180, 70, 40)) -> bytes:
    img = Image.new("RGB", (400, 400), "black")
    d = ImageDraw.Draw(img)
    d.ellipse((20, 20, 380, 380), fill=color)
    d.ellipse((250, 170, 300, 220), fill=(250, 220, 150))
    buf = io.BytesIO()
    img.save(buf, "JPEG")
    return buf.getvalue()


@pytest.fixture(scope="module")
def client():
    with TestClient(app) as c:
        yield c


def auth(token):
    return {"Authorization": f"Bearer {token}"}


@pytest.fixture(scope="module")
def tokens(client):
    admin = client.post("/auth/login", json={"email": "admin@test.com", "password": "AdminPass123"})
    assert admin.status_code == 200, admin.text
    a = admin.json()["access_token"]

    r = client.post("/auth/register", json={"name": "Mona Patient", "email": "mona@test.com",
                                            "password": "secret123", "age": 52,
                                            "medical_history": "Type 2 diabetes for 10 years"})
    assert r.status_code == 201, r.text
    assert r.json()["user"]["role"] == "patient"
    p = r.json()["access_token"]

    r = client.post("/admin/users", headers=auth(a), json={
        "name": "Dr. Karim", "email": "karim@test.com", "password": "doctor123", "role": "doctor"})
    assert r.status_code == 201, r.text
    d = client.post("/auth/login", json={"email": "karim@test.com", "password": "doctor123"}).json()["access_token"]
    return {"admin": a, "patient": p, "doctor": d}


def test_health(client):
    r = client.get("/")
    assert r.status_code == 200 and r.json()["model"]["mode"] == "demo"


def test_duplicate_email_and_bad_login(client, tokens):
    r = client.post("/auth/register", json={"name": "X", "email": "mona@test.com", "password": "secret123"})
    assert r.status_code in (409, 422)
    assert client.post("/auth/login", json={"email": "mona@test.com", "password": "nope1234"}).status_code == 401


def test_requires_auth(client):
    assert client.get("/auth/me").status_code == 401
    assert client.get("/scans/mine").status_code == 401


def test_full_flow(client, tokens):
    r = client.post("/scans", headers=auth(tokens["patient"]),
                    files={"image": ("eye.jpg", fake_fundus(), "image/jpeg")},
                    data={"eye": "left", "notes": "blurry vision lately"})
    assert r.status_code == 201, r.text
    scan = r.json()
    assert scan["status"] == "pending" and scan["is_demo"] is True
    assert abs(sum(scan["probabilities"].values()) - 1) < 0.01
    assert scan["predicted_label"] in scan["probabilities"]
    assert scan["info"]["recommendation"] and scan["disclaimer"]

    assert client.get(scan["image_url"]).status_code == 200
    assert client.get(scan["heatmap_url"]).headers["content-type"] == "image/jpeg"
    assert client.get(scan["image_url"].replace("sig=", "sig=0")).status_code == 403

    again = client.post("/scans", headers=auth(tokens["patient"]),
                        files={"image": ("eye.jpg", fake_fundus(), "image/jpeg")}).json()
    assert again["predicted_label"] == scan["predicted_label"]

    assert len(client.get("/scans/mine", headers=auth(tokens["patient"])).json()) == 2
    assert client.post("/scans", headers=auth(tokens["doctor"]),
                       files={"image": ("e.jpg", fake_fundus(), "image/jpeg")}).status_code == 403

    queue = client.get("/doctor/scans", headers=auth(tokens["doctor"])).json()
    assert {s["id"] for s in queue} >= {scan["id"]}
    detail = client.get(f"/doctor/scans/{scan['id']}", headers=auth(tokens["doctor"])).json()
    assert detail["patient_medical_history"].startswith("Type 2")
    r = client.post(f"/doctor/scans/{scan['id']}/review", headers=auth(tokens["doctor"]),
                    json={"decision": "confirmed", "final_label": "Diabetic Retinopathy",
                          "notes": "Mild NPDR. Follow up in 6 months."})
    assert r.status_code == 200, r.text
    assert r.json()["status"] == "confirmed" and r.json()["doctor"]["name"] == "Dr. Karim"

    mine = client.get(f"/scans/{scan['id']}", headers=auth(tokens["patient"])).json()
    assert mine["final_label"] == "Diabetic Retinopathy"
    assert "blood sugar" in " ".join(mine["info"]["prevention"]).lower()
    assert len(client.get("/doctor/scans", headers=auth(tokens["doctor"])).json()) == 1


def test_validation(client, tokens):
    r = client.post("/scans", headers=auth(tokens["patient"]),
                    files={"image": ("x.jpg", b"not an image", "image/jpeg")})
    assert r.status_code == 400
    r = client.post("/doctor/scans/1/review", headers=auth(tokens["doctor"]),
                    json={"decision": "confirmed", "final_label": "Flu"})
    assert r.status_code == 422


def test_other_patient_cannot_see_scan(client, tokens):
    other = client.post("/auth/register", json={"name": "Omar", "email": "omar@test.com",
                                                "password": "secret123"}).json()["access_token"]
    assert client.get("/scans/1", headers=auth(other)).status_code == 404


def test_admin(client, tokens):
    users = client.get("/admin/users", headers=auth(tokens["admin"])).json()
    karim = next(u for u in users if u["email"] == "karim@test.com")
    assert client.delete(f"/admin/users/{karim['id']}", headers=auth(tokens["admin"])).status_code == 204
    assert client.post("/auth/login", json={"email": "karim@test.com", "password": "doctor123"}).status_code == 403
    assert client.get("/doctor/scans", headers=auth(tokens["doctor"])).status_code == 401
    stats = client.get("/admin/stats", headers=auth(tokens["admin"])).json()
    assert stats["scans_total"] >= 2 and stats["users_by_role"]["patient"] == 2
    assert client.get("/admin/stats", headers=auth(tokens["patient"])).status_code == 403


def test_profile_update(client, tokens):
    r = client.patch("/auth/me", headers=auth(tokens["patient"]), json={"medical_history": "Diabetes, hypertension"})
    assert r.status_code == 200 and r.json()["medical_history"] == "Diabetes, hypertension"


def test_eight_classes_and_arabic(client, tokens):
    r = client.post("/scans", headers={**auth(tokens["patient"]), "Accept-Language": "ar"},
                    files={"image": ("eye.jpg", fake_fundus((120, 60, 30)), "image/jpeg")})
    assert r.status_code == 201, r.text
    scan = r.json()
    assert len(scan["probabilities"]) == 8
    assert {"AMD", "Hypertensive Retinopathy", "Pathological Myopia", "Other"} <= set(scan["probabilities"])
    assert any("؀" <= ch <= "ۿ" for ch in scan["info"]["summary"])
    assert any("؀" <= ch <= "ۿ" for ch in scan["disclaimer"])
    en = client.get(f"/scans/{scan['id']}", headers=auth(tokens["patient"])).json()
    assert en["info"]["summary"].isascii()


def test_arabic_errors(client):
    r = client.post("/auth/login", headers={"Accept-Language": "ar"},
                    json={"email": "nobody@test.com", "password": "whatever1"})
    assert r.status_code == 401 and r.json()["detail"] == "البريد الإلكتروني أو كلمة المرور غير صحيحة"
    r = client.post("/auth/register", headers={"Accept-Language": "ar"},
                    json={"name": "Ali", "email": "bad-email", "password": "short"})
    assert r.status_code == 422
    msgs = [d["msg"] for d in r.json()["detail"]]
    assert "البريد الإلكتروني غير صحيح" in msgs and "كلمة المرور يجب ألا تقل عن 8 أحرف" in msgs
    assert client.get("/auth/me", headers={"Accept-Language": "ar"}).json()["detail"] == "يجب تسجيل الدخول أولاً"


def test_external_eye_scan(client, tokens):
    r = client.post("/scans", headers=auth(tokens["patient"]),
                    files={"image": ("eye.jpg", fake_fundus((230, 190, 170)), "image/jpeg")},
                    data={"scan_type": "external", "eye": "right"})
    assert r.status_code == 201, r.text
    scan = r.json()
    assert scan["scan_type"] == "external"
    assert set(scan["probabilities"]) == {"Normal", "Conjunctivitis", "Uveitis", "Cataract", "Eyelid Drooping"}
    assert client.post("/scans", headers=auth(tokens["patient"]),
                       files={"image": ("eye.jpg", fake_fundus(), "image/jpeg")},
                       data={"scan_type": "xray"}).status_code == 422
    stats_models = client.get("/").json()["models"]
    assert set(stats_models) == {"fundus", "external"}


def test_schema_upgrade_adds_scan_type(tmp_path):
    import sqlalchemy as sa
    from app import database
    old = sa.create_engine(f"sqlite:///{tmp_path}/old.db")
    with old.begin() as conn:
        conn.execute(sa.text("CREATE TABLE scans (id INTEGER PRIMARY KEY, eye VARCHAR(10))"))
        conn.execute(sa.text("INSERT INTO scans (id, eye) VALUES (1, 'left')"))
    original = database.engine
    database.engine = old
    try:
        database.upgrade_schema()
    finally:
        database.engine = original
    with old.connect() as conn:
        assert conn.execute(sa.text("SELECT scan_type FROM scans")).scalar() == "fundus"
