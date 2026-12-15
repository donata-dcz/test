from datetime import UTC, datetime

import httpx
import pytest

from app.connectors.timer import Daily, Weekly
from app.registry import NodeContext

pytestmark = pytest.mark.anyio


def at(text: str) -> NodeContext:
    return NodeContext(now=datetime.fromisoformat(text).replace(tzinfo=UTC), http=httpx.AsyncClient())


async def test_first_poll_does_not_replay_the_past():
    result = await Daily().poll(at("2026-12-13T10:30"), {"hour": "9"}, {})
    assert result.events == []
    assert result.cursor == {"last": "2026-12-13T09:00"}


async def test_daily_fires_once_per_day():
    cursor = {"last": "2026-12-13T09:00"}
    before = await Daily().poll(at("2026-12-14T08:59"), {"hour": "9"}, cursor)
    assert before.events == []

    fired = await Daily().poll(at("2026-12-14T09:01"), {"hour": "9"}, before.cursor)
    assert [event.key for event in fired.events] == ["2026-12-14T09:00"]
    assert fired.events[0].outputs == {"date": "2026-12-14", "time": "09:00", "weekday": "monday"}

    again = await Daily().poll(at("2026-12-14T15:00"), {"hour": "9"}, fired.cursor)
    assert again.events == []


async def test_weekly_fires_on_its_day_only():
    params = {"day": "wednesday", "hour": "18"}
    cursor = {"last": "2026-12-09T18:00"}  # a Wednesday
    monday = await Weekly().poll(at("2026-12-14T20:00"), params, cursor)
    assert monday.events == []
    wednesday = await Weekly().poll(at("2026-12-16T18:00"), params, cursor)
    assert [event.key for event in wednesday.events] == ["2026-12-16T18:00"]


@pytest.mark.parametrize("hour, valid", [("0", True), ("23", True), ("24", False), ("9.5", False), ("-1", False)])
def test_hour_must_be_a_whole_hour(hour, valid):
    assert (Daily().validate({"hour": hour}) == []) is valid
