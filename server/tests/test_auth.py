import uuid

from fastapi import HTTPException

from app.auth import check_password, hash_password, make_token, read_token

PASSWORD = "motdepasse12!"


def test_the_password_is_not_stored_as_it_is():
    stored_hash = hash_password(PASSWORD)
    assert stored_hash != PASSWORD
    assert check_password(PASSWORD, stored_hash) == True
    assert check_password("wrongpassword1!", stored_hash) == False


def test_a_token_gives_back_the_user():
    user_id = uuid.uuid4()
    token = make_token(user_id, "login")
    assert read_token(token, "login") == user_id


def test_a_confirmation_token_cannot_be_used_to_log_in():
    token = make_token(uuid.uuid4(), "confirm")
    refused = False
    try:
        read_token(token, "login")
    except HTTPException:
        refused = True
    assert refused == True


def test_an_expired_token_is_refused():
    token = make_token(uuid.uuid4(), "login", hours=-1)
    refused = False
    try:
        read_token(token, "login")
    except HTTPException:
        refused = True
    assert refused == True


def test_register_refuses_a_weak_password(client):
    response = client.post(
        "/auth/register",
        json={"username": "helena", "email": "helena@example.com", "password": "short1!"},
    )
    assert response.status_code == 422


def test_register_errors_never_send_the_password_back(client):
    # no username
    response = client.post("/auth/register", json={"email": "helena@example.com", "password": PASSWORD})
    assert response.status_code == 422
    assert PASSWORD not in response.text


def test_session_without_a_token_has_no_user(client):
    response = client.get("/auth/session")
    assert response.status_code == 200
    assert response.json() == {"user": None}


def test_session_with_a_bad_token_has_no_user(client):
    response = client.get("/auth/session", headers={"Authorization": "Bearer not-a-token"})
    assert response.status_code == 200
    assert response.json() == {"user": None}


def test_logout_erases_the_session_cookie(client):
    response = client.post("/auth/logout", cookies={"session": "any-token"})
    assert response.status_code == 204
    cookie = response.headers["set-cookie"]
    assert cookie.startswith('session=""')
    assert "Max-Age=0" in cookie and "HttpOnly" in cookie and "Secure" in cookie


def test_logout_without_a_session_is_not_an_error(client):
    assert client.post("/auth/logout").status_code == 204
