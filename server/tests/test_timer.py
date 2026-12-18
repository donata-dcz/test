from datetime import UTC, datetime

import httpx
import pytest

from app.connectors.timer import DateReached, IntervalElapsed
from app.registry import NodeContext

pytestmark = pytest.mark.anyio


def at(text: str) -> NodeContext:
    return NodeContext(now=datetime.fromisoformat(text).replace(tzinfo=UTC), http=httpx.AsyncClient())


async def test_interval_first_poll_starts_the_clock_without_replaying_the_past():
    result = await IntervalElapsed().poll(at("2026-12-14T10:00"), {"every_minutes": "15"}, {})
    assert result.events == []
    assert result.cursor == {"next": "2026-12-14T10:15:00"}


async def test_interval_fires_once_per_elapsed_interval():
    params = {"every_minutes": "15"}
    cursor = {"next": "2026-12-14T10:15:00"}
    early = await IntervalElapsed().poll(at("2026-12-14T10:14"), params, cursor)
    assert early.events == [] and early.cursor == cursor

    fired = await IntervalElapsed().poll(at("2026-12-14T10:16"), params, cursor)
    assert [event.key for event in fired.events] == ["2026-12-14T10:15:00"]
    assert fired.events[0].outputs == {"fired_at": "2026-12-14T10:15:00"}
    assert fired.cursor == {"next": "2026-12-14T10:30:00"}


async def test_interval_does_not_replay_the_intervals_missed_during_a_stop():
    result = await IntervalElapsed().poll(at("2026-12-14T12:07"), {"every_minutes": "15"}, {"next": "2026-12-14T10:15:00"})
    assert len(result.events) == 1
    assert result.cursor == {"next": "2026-12-14T12:15:00"}


async def test_interval_in_minutes_below_one_hour_is_supported():
    result = await IntervalElapsed().poll(at("2026-12-14T10:01"), {"every_minutes": "1"}, {"next": "2026-12-14T10:00:30"})
    assert [event.key for event in result.events] == ["2026-12-14T10:00:30"]


@pytest.mark.parametrize(
    "minutes, valid",
    [("1", True), ("90", True), ("525600", True), ("0", False), ("-5", False), ("1.5", False), ("abc", False), ("525601", False)],
)
def test_interval_must_be_a_whole_number_of_minutes(minutes, valid):
    assert (IntervalElapsed().validate({"every_minutes": minutes}) == []) is valid


async def test_date_reached_fires_once_when_the_date_comes():
    params = {"datetime": "2026-12-24T09:30", "timezone": "Europe/Paris"}  # 08:30 UTC
    armed = await DateReached().poll(at("2026-12-20T10:00"), params, {})
    assert armed.events == [] and armed.cursor == {"armed": True}

    early = await DateReached().poll(at("2026-12-24T08:29"), params, armed.cursor)
    assert early.events == []

    fired = await DateReached().poll(at("2026-12-24T08:31"), params, armed.cursor)
    assert [event.key for event in fired.events] == ["2026-12-24T08:30:00"]
    assert fired.events[0].outputs == {"fired_at": "2026-12-24T08:30:00"}

    again = await DateReached().poll(at("2026-12-25T08:31"), params, fired.cursor)
    assert again.events == []


async def test_date_already_past_when_activated_never_fires():
    params = {"datetime": "2026-01-01T00:00", "timezone": "UTC"}
    result = await DateReached().poll(at("2026-12-14T10:00"), params, {})
    assert result.events == [] and result.cursor == {"done": True}


def test_date_reached_checks_the_date_and_the_time_zone():
    assert DateReached().validate({"datetime": "2026-12-24T09:30", "timezone": "Europe/Paris"}) == []
    errors = DateReached().validate({"datetime": "demain", "timezone": "Mars/Phobos"})
    assert {error.field for error in errors} == {"datetime", "timezone"}
