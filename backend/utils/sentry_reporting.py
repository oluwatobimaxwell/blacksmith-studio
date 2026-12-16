"""`SentryReporting`: starts error reporting, from the environment's DSN at
start-up or from one saved in the setup wizard."""

from __future__ import annotations

import threading

import sentry_sdk
from sentry_sdk.integrations.celery import CeleryIntegration
from sentry_sdk.integrations.django import DjangoIntegration

__all__ = ['SentryReporting']


class SentryReporting:
    _lock = threading.Lock()
    _tried_saved = False

    @staticmethod
    def start(*, dsn: str, environment: str, release: str, traces_sample_rate: float, role: str) -> None:
        sentry_sdk.init(
            dsn=dsn,
            environment=environment,
            # `None` rather than `''`: an empty string is a release named
            # empty string, and every event lands under it.
            release=release or None,
            integrations=[DjangoIntegration(), CeleryIntegration()],
            traces_sample_rate=traces_sample_rate,
            send_default_pii=False,
            # Nothing we call reports to Sentry, and the trace headers it adds to
            # outgoing calls are signed into bucket requests, which Supabase then
            # rejects as a signature mismatch.
            trace_propagation_targets=[],
        )
        # Four processes share one project. Without this the first question
        # about any event is "which container was that", and the answer is
        # not in the stack trace. Set on the global scope so it survives the
        # per-request and per-task scopes the integrations fork.
        sentry_sdk.get_global_scope().set_tag('role', role)

    @classmethod
    def start_saved(cls, **_signal) -> None:
        """Once per process, at its first request or task: starts reporting to
        a DSN saved in the setup wizard, when the environment gave none."""
        if cls._tried_saved:
            return
        with cls._lock:
            if cls._tried_saved:
                return
            cls._tried_saved = True
            from django.conf import settings

            from utils.instance import InstanceValues

            if settings.SENTRY_DSN:
                return
            dsn = InstanceValues.get('SENTRY_DSN')
            if dsn:
                cls.start(
                    dsn=dsn, environment=settings.SENTRY_ENVIRONMENT, release=settings.SENTRY_RELEASE,
                    traces_sample_rate=settings.SENTRY_TRACES_SAMPLE_RATE, role=settings.ROLE,
                )
