# Persistence PoC

Stores one sample workflow as a JSON document in PostgreSQL, MySQL, and
MongoDB, reads it back, and checks it is unchanged. The workflow has a trigger,
a condition, and two reactions on its true/false branches.

From `poc/database`:

```bash
docker compose up -d --wait --quiet-pull
.venv/bin/python workflow.py
```

## Env configuration

The environment variables for the database connection are read from a local `.env` file. The `.env` file is ignored by Git and should be created with the following content:

```bash
POSTGRES_DB=to_fill
POSTGRES_USER=to_fill
POSTGRES_PASSWORD=to_fill
POSTGRES_HOST=127.0.0.1
POSTGRES_PORT=5433

MYSQL_DB=to_fill
MYSQL_USER=to_fill
MYSQL_PASSWORD=to_fill
MYSQL_ROOT_PASSWORD=to_fill
MYSQL_HOST=127.0.0.1
MYSQL_PORT=3307

MONGODB_URI=mongodb://127.0.0.1:27018
```

The local `.env` supplies connection settings and is ignored by Git. This
small test checks workflow persistence only; it does not execute workflows or
compare performance.
