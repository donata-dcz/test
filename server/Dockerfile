FROM python:3.12-slim

# Set by the CI image build: the version and the commit the image was built from.
ARG APP_VERSION=0.1.0
ARG APP_COMMIT=unknown
LABEL org.opencontainers.image.title="area-server" \
      org.opencontainers.image.version=$APP_VERSION \
      org.opencontainers.image.revision=$APP_COMMIT

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PIP_NO_CACHE_DIR=1 \
    APP_VERSION=$APP_VERSION \
    APP_COMMIT=$APP_COMMIT

WORKDIR /app

COPY requirements.txt .
RUN pip install -r requirements.txt

COPY alembic.ini ./
COPY migrations ./migrations
COPY app ./app

RUN useradd --create-home --uid 10001 area
USER area

EXPOSE 8080
# /healthz answers 503 when a dependency is down: urlopen then fails. No curl in the slim image.
HEALTHCHECK --interval=30s --timeout=5s --start-period=30s --retries=3 \
    CMD ["python", "-c", "import urllib.request; urllib.request.urlopen('http://127.0.0.1:8080/healthz', timeout=4)"]
# Bring the schema up to date, then serve. Re-running migrations is a no-op.
CMD ["sh", "-c", "alembic upgrade head && exec uvicorn app.main:app --host 0.0.0.0 --port 8080"]
