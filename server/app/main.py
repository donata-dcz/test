import asyncio
import logging
from contextlib import asynccontextmanager

import uvicorn
from fastapi import FastAPI
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware

from app.config import get_settings
from app.connectors import build_registry
from app.db import get_engine, get_sessionmaker
from app.routers import about, auth, connections, health, oauth, oidc, services, workflows
from app.runner import Runner
from app.scheduler import Scheduler


@asynccontextmanager
async def lifespan(app: FastAPI):
    settings = get_settings()
    background: dict[str, asyncio.Task] = {}
    if settings.scheduler_enabled:
        scheduler = Scheduler(app.state.registry, get_sessionmaker(), settings.poll_intervals)
        runner = Runner(app.state.registry, get_sessionmaker())
        background = {
            "scheduler": asyncio.create_task(scheduler.run()),
            "runner": asyncio.create_task(runner.run()),
        }
    # Read by /healthz.
    app.state.background = background
    yield
    for task in background.values():
        task.cancel()
    await asyncio.gather(*background.values(), return_exceptions=True)
    await get_engine().dispose()


def create_app() -> FastAPI:
    settings = get_settings()

    # httpx logs full URLs at INFO, and a webhook URL is a secret.
    logging.getLogger("httpx").setLevel(logging.WARNING)

    app = FastAPI(
        title=settings.app_name,
        version=settings.app_version,
        lifespan=lifespan,
    )

    # Built before serving: a wrong connector declaration stops the start-up.
    app.state.registry = build_registry()

    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origins,
        allow_origin_regex=r"^http://(localhost|127\.0\.0\.1)(:\d+)?$",
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    app.include_router(health.router)
    app.include_router(about.router)
    app.include_router(services.router)
    app.include_router(connections.router)
    app.include_router(auth.router)
    app.include_router(oidc.router)
    app.include_router(oauth.router)
    app.include_router(workflows.router)

    app.add_exception_handler(
        RequestValidationError,
        auth.hide_inputs_on_auth_routes,
    )

    return app


app = create_app()


def run() -> None:
    uvicorn.run(
        "app.main:app",
        host="0.0.0.0",
        port=get_settings().port,
    )


if __name__ == "__main__":
    run()
