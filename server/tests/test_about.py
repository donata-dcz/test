import time


def test_about_follows_subject_format(client):
    before = int(time.time())
    body = client.get("/about.json").json()
    assert set(body) == {"client", "server"}
    assert isinstance(body["client"]["host"], str)
    assert before <= body["server"]["current_time"] <= int(time.time())
    assert isinstance(body["server"]["services"], list)
