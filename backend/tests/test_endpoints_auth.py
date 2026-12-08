"""API endpoint authentication, validation, and health tests."""

from fastapi.testclient import TestClient

from app.main import app
from app.security import AuthenticatedUser, get_current_user

client = TestClient(app)


def test_health_and_root_endpoints():
    r_root = client.get("/")
    assert r_root.status_code == 200
    assert r_root.json()["tagline"] == "Understand Anything, Easily."

    r_health = client.get("/api/health")
    assert r_health.status_code == 200
    data = r_health.json()
    assert data["status"] == "ok"
    assert "limits" in data


def test_protected_endpoints_require_authentication():
    protected_gets = ["/api/profile", "/api/history", "/api/bookmarks", "/api/documents"]
    for path in protected_gets:
        resp = client.get(path)
        assert resp.status_code == 401, f"Expected 401 on GET {path}, got {resp.status_code}"

    protected_posts = [
        ("/api/simplify", {"text": "Sample text that is long enough."}),
        ("/api/translate", {"text": "Hello", "target_language": "Spanish"}),
        ("/api/generate-quiz", {"text": "Some educational source paragraph."}),
        ("/api/ask-document", {"document_id": "123", "question": "What is chapter 1?"}),
    ]
    for path, body in protected_posts:
        resp = client.post(path, json=body)
        assert resp.status_code == 401, f"Expected 401 on POST {path}, got {resp.status_code}"


def test_difficulty_endpoint_with_authenticated_user():
    app.dependency_overrides[get_current_user] = lambda: AuthenticatedUser(
        id="00000000-0000-0000-0000-000000000001",
        email="learner@example.com",
        access_token="test-token",
    )
    try:
        bad = client.post("/api/difficulty", json={"text": "short"})
        assert bad.status_code == 422

        good = client.post(
            "/api/difficulty",
            json={
                "text": (
                    "Photosynthesis is the biological process by which green plants convert "
                    "sunlight, water, and carbon dioxide into glucose and oxygen."
                )
            },
        )
        assert good.status_code == 200
        body = good.json()
        assert body["word_count"] >= 15
        assert "approximate" in body["disclaimer"].lower()
    finally:
        app.dependency_overrides.clear()

