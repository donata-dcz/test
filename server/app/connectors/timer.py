"""Timer: start a workflow every day or every week at a given hour (UTC)."""

from datetime import datetime, timedelta
from typing import Any

from app.registry import (
    ActionNode,
    Event,
    Field,
    NodeContext,
    Option,
    Output,
    ParamError,
    PollResult,
    Service,
    Text,
)

# Only reads the clock: a short interval keeps the run close to the hour.
POLL_INTERVAL = 15

DAYS = ("monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday")
DAY_LABELS = {
    "monday": Text(fr="Lundi", en="Monday"),
    "tuesday": Text(fr="Mardi", en="Tuesday"),
    "wednesday": Text(fr="Mercredi", en="Wednesday"),
    "thursday": Text(fr="Jeudi", en="Thursday"),
    "friday": Text(fr="Vendredi", en="Friday"),
    "saturday": Text(fr="Samedi", en="Saturday"),
    "sunday": Text(fr="Dimanche", en="Sunday"),
}

HOUR = Field(
    name="hour",
    label=Text(fr="Heure (UTC, 0 à 23)", en="Hour (UTC, 0 to 23)"),
    type="number",
    placeholder=Text(fr="9", en="9"),
)
OUTPUTS = (
    Output("date", Text(fr="Date du déclenchement (AAAA-MM-JJ)", en="Date of the run (YYYY-MM-DD)")),
    Output("time", Text(fr="Heure du déclenchement (HH:MM, UTC)", en="Time of the run (HH:MM, UTC)")),
    Output("weekday", Text(fr="Jour de la semaine, en anglais", en="Day of the week")),
)


def _check_hour(params: dict[str, str]) -> list[ParamError]:
    value = params["hour"]
    if value.isdigit() and 0 <= int(value) <= 23:
        return []
    return [
        ParamError(
            "hour",
            "V-PARAM-NUMBER",
            Text(fr="Indiquez une heure entière de 0 à 23.", en="Enter a whole hour from 0 to 23."),
        )
    ]


def _poll(latest: datetime, cursor: dict[str, Any]) -> PollResult:
    """Emit the latest scheduled time once. The first poll only sets the cursor."""
    key = latest.strftime("%Y-%m-%dT%H:%M")
    if "last" not in cursor or cursor["last"] >= key:
        return PollResult(events=[], cursor={"last": max(key, cursor.get("last", key))})
    event = Event(
        key=key,
        outputs={
            "date": latest.strftime("%Y-%m-%d"),
            "time": latest.strftime("%H:%M"),
            "weekday": DAYS[latest.weekday()],
        },
        summary=Text(fr=f"Rendez-vous du {key} UTC", en=f"Scheduled time {key} UTC"),
    )
    return PollResult(events=[event], cursor={"last": key})


class Daily(ActionNode):
    name = "daily"
    poll_interval = POLL_INTERVAL
    description = Text(fr="Chaque jour à une heure donnée", en="Every day at a given hour")
    fields = (HOUR,)
    outputs = OUTPUTS

    def check(self, params: dict[str, str]) -> list[ParamError]:
        return _check_hour(params)

    async def poll(self, context: NodeContext, params: dict[str, str], cursor: dict[str, Any]) -> PollResult:
        latest = context.now.replace(hour=int(params["hour"]), minute=0, second=0, microsecond=0)
        if latest > context.now:
            latest -= timedelta(days=1)
        return _poll(latest, cursor)


class Weekly(ActionNode):
    name = "weekly"
    poll_interval = POLL_INTERVAL
    description = Text(fr="Chaque semaine, un jour et une heure donnés", en="Every week on a given day and hour")
    fields = (
        Field(
            name="day",
            label=Text(fr="Jour", en="Day"),
            type="select",
            options=tuple(Option(day, DAY_LABELS[day]) for day in DAYS),
        ),
        HOUR,
    )
    outputs = OUTPUTS

    def check(self, params: dict[str, str]) -> list[ParamError]:
        return _check_hour(params)

    async def poll(self, context: NodeContext, params: dict[str, str], cursor: dict[str, Any]) -> PollResult:
        today = context.now.replace(hour=int(params["hour"]), minute=0, second=0, microsecond=0)
        latest = today - timedelta(days=(today.weekday() - DAYS.index(params["day"])) % 7)
        if latest > context.now:
            latest -= timedelta(weeks=1)
        return _poll(latest, cursor)


SERVICE = Service(
    name="timer",
    title=Text(fr="Minuteur", en="Timer"),
    description=Text(fr="Déclenche un workflow à heure fixe", en="Starts a workflow at a fixed time"),
    auth="none",
    actions=(Daily(), Weekly()),
)
