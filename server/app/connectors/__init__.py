"""Every connector the server offers.

To add one: write app/connectors/<service>.py exposing SERVICE, then add it
to CONNECTORS below. Nothing else changes: not the engine, not the routes.

The list is static on purpose: no plugin discovery, no third-party code
loaded at run time.
"""

from app.connectors import discord, google, rss, timer
from app.registry import Registry, Service

CONNECTORS: tuple[Service, ...] = (
    timer.SERVICE,
    discord.SERVICE,
    rss.SERVICE,
    google.SERVICE,
)


def build_registry() -> Registry:
    registry = Registry()
    for service in CONNECTORS:
        registry.register(service)
    registry.freeze()
    return registry