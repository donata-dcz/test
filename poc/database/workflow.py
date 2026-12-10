import json
import os
from pathlib import Path

import pymysql
import psycopg
from dotenv import load_dotenv
from psycopg.types.json import Jsonb
from pymongo import MongoClient

load_dotenv(Path(__file__).with_name(".env"))

WORKFLOW = {
    "id": "poc-workflow",
    "owner": "poc-user",
    "nodes": [
        {"id": "trigger", "type": "trigger", "next": "condition"},
        {
            "id": "condition",
            "type": "condition",
            "true": "notify",
            "false": "create_task",
        },
        {"id": "notify", "type": "reaction", "service": "discord"},
        {"id": "create_task", "type": "reaction", "service": "notion"},
    ],
}


def postgres() -> None:
    with psycopg.connect(
        host=os.getenv("POSTGRES_HOST", "127.0.0.1"),
        port=os.getenv("POSTGRES_PORT", "5433"),
        dbname=os.environ["POSTGRES_DB"],
        user=os.environ["POSTGRES_USER"],
        password=os.environ["POSTGRES_PASSWORD"],
    ) as db:
        db.execute(
            "CREATE TABLE IF NOT EXISTS poc_workflow_documents "
            "(id TEXT PRIMARY KEY, definition JSONB NOT NULL)"
        )
        db.execute(
            """
            INSERT INTO poc_workflow_documents VALUES (%s, %s)
            ON CONFLICT (id) DO UPDATE SET definition = EXCLUDED.definition
            """,
            (WORKFLOW["id"], Jsonb(WORKFLOW)),
        )
        saved = db.execute(
            "SELECT definition FROM poc_workflow_documents WHERE id = %s",
            (WORKFLOW["id"],),
        ).fetchone()[0]
    if saved != WORKFLOW:
        raise RuntimeError("PostgreSQL returned a different workflow.")


def mysql() -> None:
    with pymysql.connect(
        host=os.getenv("MYSQL_HOST", "127.0.0.1"),
        port=int(os.getenv("MYSQL_PORT", "3307")),
        user=os.environ["MYSQL_USER"],
        password=os.environ["MYSQL_PASSWORD"],
        database=os.environ["MYSQL_DB"],
        autocommit=True,
    ) as db:
        with db.cursor() as cursor:
            cursor.execute(
                "CREATE TABLE IF NOT EXISTS poc_workflow_documents "
                "(id VARCHAR(64) PRIMARY KEY, definition JSON NOT NULL)"
            )
            cursor.execute(
                """
                INSERT INTO poc_workflow_documents VALUES (%s, %s)
                ON DUPLICATE KEY UPDATE definition = VALUES(definition)
                """,
                (WORKFLOW["id"], json.dumps(WORKFLOW)),
            )
            cursor.execute(
                "SELECT definition FROM poc_workflow_documents WHERE id = %s",
                (WORKFLOW["id"],),
            )
            saved = cursor.fetchone()[0]
    if isinstance(saved, str):
        saved = json.loads(saved)
    if saved != WORKFLOW:
        raise RuntimeError("MySQL returned a different workflow.")


def mongodb() -> None:
    client = MongoClient(os.environ["MONGODB_URI"], serverSelectionTimeoutMS=5000)
    try:
        collection = client[os.getenv("MONGODB_DATABASE", "area_poc")][
            "poc_workflow_documents"
        ]
        collection.replace_one({"_id": WORKFLOW["id"]}, WORKFLOW, upsert=True)
        saved = collection.find_one({"_id": WORKFLOW["id"]})
        if saved is None:
            raise RuntimeError("MongoDB did not return the saved workflow.")
        saved.pop("_id")
    finally:
        client.close()
    if saved != WORKFLOW:
        raise RuntimeError("MongoDB returned a different workflow.")


for name, save_and_read in (
    ("PostgreSQL", postgres),
    ("MySQL", mysql),
    ("MongoDB", mongodb),
):
    save_and_read()
    print(f"{name}: workflow saved and read back")
