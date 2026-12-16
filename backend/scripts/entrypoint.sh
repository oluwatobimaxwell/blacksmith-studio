#!/usr/bin/env bash
# Dispatch on ROLE so the same image runs the web server, the celery
# worker, or the beat scheduler. Migrations gate the web container
# only — workers and beat skip them to avoid racing on startup.
set -euo pipefail

ROLE="${ROLE:-web}"

# ── connection budget ────────────────────────────────────────────────
# Every celery child process holds its own Postgres connection, and a
# daphne thread holds one while its request runs (the web server keeps
# none after; `config/settings/base/database.py`), so these two numbers
# ARE the database connection budget. Both were unset, which
# meant "however many cores the host has": daphne fell back to Python's
# `min(32, cpu + 4)` and celery to one child per core. `backend` and
# `celery-worker` are both `mode: global`, so that multiplied by every
# app-tier node, and a bigger node silently made it worse. Postgres
# answered with `FATAL: sorry, too many clients already`.
#
# Defaults over auto-sizing because the ceiling belongs to the database,
# not to the machine that happens to be running the container. Both stay
# overridable per environment.
#
# Twenty-four web threads. It was eight when every thread cost a real
# Postgres connection and the budget was 97. Behind PgBouncer the server
# sees the pool size no matter how many clients exist, so the number is
# now set by what keeps the app busy rather than by what the database
# can survive. A thread here spends about 15ms of every 16ms waiting on
# a network round trip to the database, so threads are close to free and
# 24 is not aggressive.
#
# WITHOUT a pooler this is dangerous: 24 + 4 per node against a
# `max_connections` of 100 exhausts it somewhere around the fourth app
# node. If the app is ever pointed straight at Postgres, put this back
# to 8.
#
# Four worker children: that queue's work is LLM-bound, so it waits on
# the network far more than it computes, and concurrency past a handful
# buys queued sockets rather than throughput.
ASGI_THREADS="${ASGI_THREADS:-24}"
CELERY_CONCURRENCY="${CELERY_CONCURRENCY:-4}"
export ASGI_THREADS

# True only for `true`, in any capitalisation. The compose files default
# to `false` while `.env.example` writes `False` to match
# `BILLING_ENABLED`, and a literal `= "true"` silently ignores the
# capitalised form somebody copied from the file next to it.
is_true() {
  [ "$(printf '%s' "${1:-false}" | tr '[:upper:]' '[:lower:]')" = "true" ]
}

case "$ROLE" in
  web)
    python manage.py migrate --noinput
    # The listed plans brought in line with the catalogue in code, so a
    # price or seat change ships with the deploy rather than waiting for
    # someone to run it. Idempotent: nothing changes when nothing
    # differs. It does put back an edit staff made to a listed plan in
    # the console, so a lasting change belongs in the catalogue; set
    # `APPLY_PLAN_CATALOG_ON_START=false` to hold one back.
    #
    # Never fatal. It publishes prices to the payment vendors, and a
    # vendor that is down must not keep the web server from starting.
    if is_true "${APPLY_PLAN_CATALOG_ON_START:-true}"; then
      python manage.py apply_plan_catalog || echo "apply_plan_catalog failed; plans left as they were" >&2
    fi
    # What the product built on this does as it starts, in the same shell.
    if [ -n "${WEB_START_SCRIPT:-}" ]; then
      . "$WEB_START_SCRIPT"
    fi
    echo "web: ASGI_THREADS=${ASGI_THREADS}"
    exec daphne -b 0.0.0.0 -p 8000 config.asgi:application
    ;;
  worker)
    # Default worker — consumes the `celery` queue (everything not
    # explicitly routed elsewhere). Codebase-study tasks are routed
    # to `codebase` and consumed by the explorer worker.
    echo "worker: concurrency=${CELERY_CONCURRENCY}"
    exec celery -A config worker --loglevel=info \
                --queues=celery \
                --concurrency="${CELERY_CONCURRENCY}"
    ;;
  codebase)
    # Codebase-explorer worker — dedicated queue so heavy clone +
    # tree-walk + LLM work doesn't slow down the default queue
    # planning + drafting run on.
    #
    # Two by default, and that number is about what a run *shares*
    # rather than what the box can take. Without sandboxes every run
    # cuts a worktree in one volume and queues against one sidecar —
    # a ThreadingHTTPServer with no admission control — so raising
    # this piles more onto a single process.
    #
    # With AGENT_SANDBOXES_ENABLED each run has its own container,
    # its own clone and its own CPU and memory caps, and nothing is
    # shared. Then this is worth raising, and the ceiling becomes the
    # node: a sandbox reserves 2 CPU and 4GB, so N concurrent is
    # 2N CPU and 4N GB on whichever tier they land.
    #
    # Raised here rather than defaulted up, so turning it up stays a
    # deliberate act paired with turning sandboxes on.
    mkdir -p /workspace
    exec celery -A config worker --loglevel=info \
                --queues=codebase \
                --concurrency="${CODEBASE_CONCURRENCY:-2}" \
                --hostname=codebase@%h
    ;;
  reply)
    # PR-thread replies. Same image and same workspace as `codebase`
    # — a reply reads the repository before it answers — but its own
    # worker, and so its own pool.
    #
    # A second queue on the codebase worker would not have been
    # enough: `-Q a,b` shares one pool, so two reviews in flight still
    # occupy every slot and the reply waits behind them anyway. A
    # reply is a chat message to the person waiting for it, and the
    # whole point is that it does not arrive minutes late.
    mkdir -p /workspace
    exec celery -A config worker --loglevel=info \
                --queues=reply \
                --concurrency=2 \
                --hostname=reply@%h
    ;;
  transfer)
    # Moving sandboxes to the bucket and back, and building project
    # bases: each waits on the launcher for minutes to hours while it
    # streams, so on the codebase queue two would take every slot a
    # teammate's run needs. One at a time: the server's disk and link are
    # what they share.
    exec celery -A config worker --loglevel=info \
                --queues=transfer \
                --concurrency=1 \
                --hostname=transfer@%h
    ;;
  standups)
    # Standups worker — dedicated queue + capped concurrency so the
    # nightly per-project summary fan-out (thousands of LLM calls)
    # drains a few at a time instead of starving the default queue or
    # stampeding the LLM provider.
    exec celery -A config worker --loglevel=info \
                --queues=standups \
                --concurrency=4 \
                --hostname=standups@%h
    ;;
  beat)
    # Use /tmp for the schedule file so we don't fight with the
    # named volume / mount permissions. The schedule survives
    # within a single container lifetime, which is all dev needs.
    mkdir -p /tmp/celerybeat
    exec celery -A config beat --loglevel=info --schedule=/tmp/celerybeat/schedule
    ;;
  shell)
    exec python manage.py shell
    ;;
  *)
    echo "Unknown ROLE: $ROLE" >&2
    exit 1
    ;;
esac
