import os
from contextlib import asynccontextmanager

import uvicorn
from apscheduler.schedulers.asyncio import AsyncIOScheduler
from fastapi import FastAPI
from pydantic import BaseModel

scheduler = AsyncIOScheduler()
heartbeat = {"ticks": 0}


def tick() -> None:
    heartbeat["ticks"] += 1


@asynccontextmanager
async def lifespan(_: FastAPI):
    scheduler.add_job(tick, "interval", seconds=5, id="heartbeat")
    scheduler.start()
    yield
    scheduler.shutdown(wait=False)


app = FastAPI(title="AREA POC - FastAPI", version="0.1.0", lifespan=lifespan)


class PingResponse(BaseModel):
    status: str


@app.get("/ping", response_model=PingResponse, tags=["health"])
def ping() -> PingResponse:
    return PingResponse(status="ok")


def run() -> None:
    port = int(os.environ.get("PORT", "8080"))
    uvicorn.run(app, host="0.0.0.0", port=port)


if __name__ == "__main__":
    run()
