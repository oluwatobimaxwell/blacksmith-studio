# syntax=docker/dockerfile:1.7

# ──────────────────────────────────────────────────────────────────────
# builder — installs dependencies with build toolchain
# ──────────────────────────────────────────────────────────────────────
FROM python:3.13-slim AS builder

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PIP_NO_CACHE_DIR=1 \
    PIP_DISABLE_PIP_VERSION_CHECK=1

WORKDIR /app

RUN apt-get update \
    && apt-get install -y --no-install-recommends \
        build-essential \
        libpq-dev \
        curl \
        libpango-1.0-0 \
        libpangoft2-1.0-0 \
        libharfbuzz-subset0 \
        fonts-dejavu \
        fonts-inter \
        fonts-jetbrains-mono \
        fontconfig \
    && fc-cache -f \
    && rm -rf /var/lib/apt/lists/*

COPY requirements.txt ./
RUN pip install --prefix=/install -r requirements.txt


# ──────────────────────────────────────────────────────────────────────
# overlay — code laid over Studio's: none, unless a build names an
# `overlay` context (`--build-context overlay=<folder>`)
# ──────────────────────────────────────────────────────────────────────
FROM scratch AS overlay


# ──────────────────────────────────────────────────────────────────────
# runtime — slim image, no build toolchain
# ──────────────────────────────────────────────────────────────────────
FROM python:3.13-slim AS runtime

# The product the image is: Blacksmith Studio unless told otherwise. A product built on Studio passes its own settings
# and start script.
ARG DJANGO_SETTINGS_MODULE=config.settings
ARG WEB_START_SCRIPT=

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    DJANGO_ENV=production \
    DJANGO_SETTINGS_MODULE=${DJANGO_SETTINGS_MODULE} \
    WEB_START_SCRIPT=${WEB_START_SCRIPT}

WORKDIR /app

RUN apt-get update \
    && apt-get install -y --no-install-recommends \
        libpq5 \
        libpango-1.0-0 \
        libpangoft2-1.0-0 \
        libharfbuzz-subset0 \
        fonts-dejavu \
        fonts-inter \
        fonts-jetbrains-mono \
        fontconfig \
        curl \
        git \
    && fc-cache -f \
    && rm -rf /var/lib/apt/lists/*

COPY --from=builder /install /usr/local

# The user and the folders it writes, before anything is copied in: files
# are owned by `app` as they arrive, and the steps after run as `app`. A
# `chown -R` afterwards would store every file twice, once per owner. It has
# a home: HuggingFace's downloader writes there, and fails without one.
RUN useradd --create-home --shell /usr/sbin/nologin app \
    && mkdir -p /workspace/.worktrees /tmp/fastembed_cache \
    && chown app:app /app /workspace /workspace/.worktrees /tmp/fastembed_cache

USER app

COPY --chown=app:app . .
COPY --chown=app:app --from=overlay / .

# Collect static into STATIC_ROOT for WhiteNoise.
# Override DJANGO_ENV so the collect command uses dev settings (no DB
# required) — runtime swaps it back to production via the ENV above.
RUN DJANGO_ENV=development \
    DJANGO_SECRET_KEY=build-time-only-not-used-at-runtime \
    python manage.py collectstatic --noinput --clear

# Warm the fastembed model into /tmp/fastembed_cache so no worker pays
# the ~130MB download on its first embed.
#
# Best-effort on purpose. This is an unauthenticated fetch from
# HuggingFace, which can rate-limit by IP — a shared CI egress address
# earns a 429 that no amount of retrying inside one build will clear,
# and a warm cache must never be the thing that fails a deploy. On a
# miss the first embed downloads instead, serialised across worker
# processes by the lock in
# apps/ai/framework/embeddings/fastembed.py.
RUN python -c "from fastembed import TextEmbedding; TextEmbedding(model_name='BAAI/bge-small-en-v1.5')" \
    || echo "WARNING: fastembed model not baked in — workers will fetch it on first embed"

EXPOSE 8000

ENTRYPOINT ["scripts/entrypoint.sh"]
