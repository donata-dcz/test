"""Timer: start a workflow every N minutes, or once on an exact date.

The two Actions are the ones of docs/project/Areas.md:
`timer.interval_elapsed` (parameter `every_minutes`) and
`timer.date_reached` (parameters `datetime` and `timezone`).
"""

from datetime import datetime, timedelta
from typing import Any
from zoneinfo import ZoneInfo, ZoneInfoNotFoundError

from app.registry import (
    ActionNode,
    Event,
    Field,
    NodeContext,
    Output,
    ParamError,
    PollResult,
    Service,
    Text,
)

# The timer only reads the clock: a short interval keeps a run close to its time.
POLL_INTERVAL = 15
# One year: beyond that an interval is almost certainly a typing mistake.
MAX_MINUTES = 525_600

FIRED_AT = (Output("fired_at", Text(fr="Date et heure du déclenchement (ISO 8601, UTC)", en="Date and time of the run (ISO 8601, UTC)")),)


def _iso(moment: datetime) -> str:
    return moment.strftime("%Y-%m-%dT%H:%M:%S")


def _minutes(params: dict[str, str]) -> int | None:
    value = params["every_minutes"].strip()
    return int(value) if value.isdigit() and 1 <= int(value) <= MAX_MINUTES else None


def _target(params: dict[str, str]) -> datetime | None:
    """The date of `date_reached` as an aware datetime, or None if it cannot be read."""
    try:
        local = datetime.fromisoformat(params["datetime"].strip())
        zone = ZoneInfo(params["timezone"].strip())
    except (ValueError, ZoneInfoNotFoundError, KeyError):
        return None
    return local.replace(tzinfo=zone) if local.tzinfo is None else local


class IntervalElapsed(ActionNode):
    name = "interval_elapsed"
    poll_interval = POLL_INTERVAL
    description = Text(fr="Toutes les N minutes", en="Every N minutes")
    fields = (
        Field(
            name="every_minutes",
            label=Text(fr="Toutes les (minutes)", en="Every (minutes)"),
            type="number",
            placeholder=Text(fr="15", en="15"),
        ),
    )
    outputs = FIRED_AT

    def check(self, params: dict[str, str]) -> list[ParamError]:
        if _minutes(params) is not None:
            return []
        return [
            ParamError(
                "every_minutes",
                "V-PARAM-NUMBER",
                Text(
                    fr=f"Indiquez un nombre entier de minutes, de 1 à {MAX_MINUTES}.",
                    en=f"Enter a whole number of minutes, from 1 to {MAX_MINUTES}.",
                ),
            )
        ]

    async def poll(self, context: NodeContext, params: dict[str, str], cursor: dict[str, Any]) -> PollResult:
        """The first poll starts the clock; then one event per elapsed interval, never a backlog."""
        step = timedelta(minutes=int(params["every_minutes"]))
        now = context.now
        if "next" not in cursor:
            return PollResult(events=[], cursor={"next": _iso(now + step)})
        due = datetime.fromisoformat(cursor["next"]).replace(tzinfo=now.tzinfo)
        if now < due:
            return PollResult(events=[], cursor=cursor)
        next_due = due
        while next_due <= now:  # skip the intervals missed while the server was down
            next_due += step
        event = Event(
            key=_iso(due),
            outputs={"fired_at": _iso(due)},
            summary=Text(fr=f"Intervalle écoulé ({_iso(due)} UTC)", en=f"Interval elapsed ({_iso(due)} UTC)"),
        )
        return PollResult(events=[event], cursor={"next": _iso(next_due)})


class DateReached(ActionNode):
    name = "date_reached"
    poll_interval = POLL_INTERVAL
    description = Text(fr="À une date et une heure précises", en="On an exact date and time")
    fields = (
        Field(
            name="datetime",
            label=Text(fr="Date et heure", en="Date and time"),
            type="text",
            placeholder=Text(fr="2026-12-24T09:30", en="2026-12-24T09:30"),
        ),
        Field(
            name="timezone",
            label=Text(fr="Fuseau horaire", en="Time zone"),
            type="text",
            placeholder=Text(fr="Europe/Paris", en="Europe/Paris"),
        ),
    )
    outputs = FIRED_AT

    def check(self, params: dict[str, str]) -> list[ParamError]:
        errors = []
        try:
            datetime.fromisoformat(params["datetime"].strip())
        except ValueError:
            errors.append(
                ParamError(
                    "datetime",
                    "V-PARAM-DATETIME",
                    Text(fr="Indiquez une date et une heure, par exemple 2026-12-24T09:30.", en="Enter a date and time, for example 2026-12-24T09:30."),
                )
            )
        try:
            ZoneInfo(params["timezone"].strip())
        except (ZoneInfoNotFoundError, ValueError):
            errors.append(
                ParamError(
                    "timezone",
                    "V-PARAM-TIMEZONE",
                    Text(fr="Fuseau horaire inconnu, par exemple Europe/Paris.", en="Unknown time zone, for example Europe/Paris."),
                )
            )
        return errors

    async def poll(self, context: NodeContext, params: dict[str, str], cursor: dict[str, Any]) -> PollResult:
        """Fire once. A date already past when the workflow is activated never fires."""
        target = _target(params)
        if target is None or cursor.get("done"):
            return PollResult(events=[], cursor={"done": True})
        if "armed" not in cursor:
            return PollResult(events=[], cursor={"done": True} if target <= context.now else {"armed": True})
        if context.now < target:
            return PollResult(events=[], cursor=cursor)
        fired = _iso(target.astimezone(context.now.tzinfo))
        event = Event(
            key=fired,
            outputs={"fired_at": fired},
            summary=Text(fr=f"Date atteinte ({fired} UTC)", en=f"Date reached ({fired} UTC)"),
        )
        return PollResult(events=[event], cursor={"done": True})


SERVICE = Service(
    name="timer",
    title=Text(fr="Minuteur", en="Timer"),
    description=Text(
        fr="Déclenche un workflow à intervalle régulier ou à une date précise",
        en="Starts a workflow at a regular interval or on an exact date",
    ),
    auth="none",
    actions=(IntervalElapsed(), DateReached()),
)
