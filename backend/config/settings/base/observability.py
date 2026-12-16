"""Error reporting — what we hear about after a deploy goes wrong.

Sentry is initialised in `base` rather than in `production.py` because
the worker, the beat scheduler and the standups process load `base`
too. A task that dies at 3am is exactly as worth seeing as a request
that does, and it is the one nobody is watching.

Like `attachments.py` and `payments.py`, this module reads its own
environment rather than taking it from `env.py`: the dials and the
`sentry_sdk.init` they feed are one decision, and they are easier to
keep honest sitting together. Anything added here should follow suit,
so the module stays the whole story for error reporting.

Everything is gated on `SENTRY_DSN`. Unset, `sentry_sdk.init` is never
called and the SDK does nothing at all, which is what development, CI
and anyone running this locally want. The cost of this module until
somebody sets that variable is one import.

Three choices worth knowing about.

`send_default_pii` stays False. This app holds apprentice work, AI
conversations and billing records. The helpful version of that setting
attaches request bodies and headers to events, which would put any of
it in a third party's database. Where a user's identity helps an
investigation it should be attached deliberately, not swept up.

The logging integration is left at its default, which turns every
`logger.error` and `logger.exception` into an event. There are over a
hundred in the codebase and each one is a place we already decided
something had gone wrong, so it is coverage we have already written.

That default matters more here than it usually would.
`utils.exceptions.custom_exception_handler` returns a Response for
*every* exception, including the ones nothing else handled. DRF
therefore never re-raises, Django never sees an unhandled exception,
and `got_request_exception` — the signal `DjangoIntegration` listens
on — never fires for an API 500. Without the logging integration the
most important errors in the system would reach nobody, silently, and
the dashboard would look reassuringly empty.
"""

from utils.sentry_reporting import SentryReporting

from config.settings.base.__utils__ import fraction, text
from config.settings.base.env import ROLE

# --- Environment ---

# Unset means the SDK is never initialised at all. That is the default
# on purpose: reporting is something an environment opts into.
SENTRY_DSN = text('SENTRY_DSN')

# Which deployment an event came from. Named rather than derived from
# DEBUG: staging and production both run with DEBUG off, and their
# events must not land in the same bucket.
SENTRY_ENVIRONMENT = text('SENTRY_ENVIRONMENT', 'production')

# The build an event belongs to. The deploy pipeline already writes the
# image tag as `DOKPLOY_COMMIT_HASH`, so the commit is in the
# container's environment either way and this falls back to it rather
# than asking the operator for the same value twice.
SENTRY_RELEASE = (
    text('SENTRY_RELEASE')
    or text('DOKPLOY_COMMIT_HASH')
)

# Share of requests traced. Errors are always sent; this is only the
# performance sampling, which is the part with a per-event cost.
SENTRY_TRACES_SAMPLE_RATE = fraction('SENTRY_TRACES_SAMPLE_RATE', 0.1)


# --- Wiring ---

if SENTRY_DSN:
    SentryReporting.start(
        dsn=SENTRY_DSN,
        environment=SENTRY_ENVIRONMENT,
        release=SENTRY_RELEASE,
        traces_sample_rate=SENTRY_TRACES_SAMPLE_RATE,
        role=ROLE,
    )
