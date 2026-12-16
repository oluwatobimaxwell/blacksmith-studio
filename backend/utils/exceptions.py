"""Project-wide HTTP exceptions + the custom DRF exception handler.

DRF `APIException` subclasses that aren't tied to one app — anything
a view across the project can `raise` and have DRF render. App-scoped
domain exceptions still live next to the app's services.

`custom_exception_handler` is wired in via
`REST_FRAMEWORK['EXCEPTION_HANDLER']` (see `config/settings/base.py`).
It translates billing's domain exceptions to HTTP 402 with the
structured payload the FE callout reads, and falls back to DRF's
default for everything else.
"""

from __future__ import annotations

import logging
import uuid

import sentry_sdk
from django.db.models import ProtectedError, RestrictedError
from rest_framework import status
from rest_framework.exceptions import APIException
from rest_framework.response import Response
from rest_framework.views import exception_handler as drf_exception_handler

logger = logging.getLogger(__name__)


def new_error_reference() -> str:
    """A short id shared between the server log line and the user-facing
    error. The user can quote it; support can grep it — bridging "the
    actual error" (kept in the log) and a message safe to show."""
    reference = uuid.uuid4().hex[:8]
    # The same id on the Sentry event. A user quoting a reference then
    # leads to the event itself rather than to a log search, which is
    # the whole point of minting one. A no-op when no DSN is set.
    sentry_sdk.set_tag('error_id', reference)
    return reference


# Recognisable upstream/provider failures → a safe, specific message.
# Keyed on a lower-cased substring of the exception text so we surface
# *what kind* of thing went wrong without echoing the raw provider
# payload (which can carry prompts, ids, or internals). Unmatched
# failures fall back to the generic copy.
_UPSTREAM_HINTS: tuple[tuple[str, str], ...] = (
    ('rate limit', 'The AI service is rate-limiting requests right now. Wait a few seconds and try again.'),
    ('overloaded', 'The AI service is overloaded right now. Please try again in a moment.'),
    ('timeout', 'The AI service took too long to respond. Please try again.'),
    ('timed out', 'The AI service took too long to respond. Please try again.'),
    ('context length', 'This conversation is too long for the AI to handle in one turn. Start a fresh channel to keep going.'),
    ('maximum context', 'This conversation is too long for the AI to handle in one turn. Start a fresh channel to keep going.'),
    ('content filter', 'The AI declined to answer this request. Try rephrasing it.'),
    ('content_policy', 'The AI declined to answer this request. Try rephrasing it.'),
    ('invalid_api_key', 'The AI service rejected our credentials — this is on us, and the team has been alerted.'),
    ('authentication', 'The AI service rejected our credentials — this is on us, and the team has been alerted.'),
)

GENERIC_UPSTREAM_MESSAGE = (
    "The assistant couldn't complete this request. Please try again in a "
    'moment.'
)


def classify_upstream_error(exc: Exception) -> str:
    """A safe, user-facing message for an unexpected upstream failure —
    specific when the cause is recognisable, generic otherwise. Never
    returns the raw exception text."""
    text = str(exc).lower()
    for needle, message in _UPSTREAM_HINTS:
        if needle in text:
            return message
    return GENERIC_UPSTREAM_MESSAGE


class UpstreamUnavailable(APIException):
    """502 surfaced when an upstream provider rejects a request.

    Prefer building this via `upstream_failure()`, which logs the real
    cause under a reference id and classifies the message.
    `error_reference` is echoed to the client (as `error_id`) by
    `custom_exception_handler`.
    """

    status_code = status.HTTP_502_BAD_GATEWAY
    default_code = 'upstream_unavailable'
    default_detail = 'Upstream service unavailable.'

    def __init__(self, detail=None, code=None, *, error_reference: str | None = None):
        super().__init__(detail, code)
        self.error_reference = error_reference


def upstream_failure(exc: Exception, *, context: str) -> UpstreamUnavailable:
    """Turn an unexpected failure into a clean 502 that is safe but
    useful: log the real traceback under a short reference id, and hand
    the client a *classified* message carrying that same id. The raw
    cause never reaches the user — it lives in the log, and (in DEBUG)
    the exception handler echoes it on the response for local dev."""
    reference = new_error_reference()
    logger.exception('upstream failure — %s [ref=%s]', context, reference)
    return UpstreamUnavailable(
        detail=classify_upstream_error(exc),
        error_reference=reference,
    )


def custom_exception_handler(exc, context):
    """DRF exception handler — translates billing domain exceptions to
    HTTP 402 with structured payloads; falls back to DRF default."""

    # Lazy import — apps.billing depends on utils.models, which would
    # circle back through here at module load if we imported at top.
    from apps.billing.exceptions import (
        QuotaExceeded,
        WorkspaceExpired,
        WriteBlockedPastDue,
    )

    from apps.billing.exceptions import CreditOnlyWorkspace, FreePlanNotForSale, NoProviderSubscription, PlanNotForWorkspace, PriceNotPublished
    from apps.ai.services.exceptions import MeetingsNotHeld
    from apps.organizations.exceptions import TeamRoleRefused, DisciplineRefused, WorkspaceSetupRequired

    if isinstance(exc, PlanNotForWorkspace):
        return Response(
            {'plan_slug': ["That plan isn't offered for this kind of workspace."]},
            status=status.HTTP_400_BAD_REQUEST,
        )

    if isinstance(exc, CreditOnlyWorkspace):
        return Response({'code': exc.code, 'detail': CreditOnlyWorkspace.DETAIL}, status=status.HTTP_400_BAD_REQUEST)

    if isinstance(exc, FreePlanNotForSale):
        return Response(
            {'code': 'free_plan', 'detail': 'The free plan isn’t bought. Cancel your paid plan and the workspace moves to it at the end of the period you paid for.'},
            status=status.HTTP_400_BAD_REQUEST,
        )

    if isinstance(exc, PriceNotPublished):
        # Ours to fix, not theirs: the vendor has no price for the plan
        # yet. Logged with what is missing; the reader gets a sentence.
        logger.error('checkout without a vendor price: %s', exc)
        return Response(
            {'code': 'price_unavailable', 'detail': "This plan can't be bought right now. Try again in a few minutes."},
            status=status.HTTP_503_SERVICE_UNAVAILABLE,
        )

    if isinstance(exc, NoProviderSubscription):
        return Response(
            {'code': exc.code, 'detail': NoProviderSubscription.DETAIL},
            status=status.HTTP_409_CONFLICT,
        )

    if isinstance(exc, MeetingsNotHeld):
        return Response({'code': 'meetings_not_held', 'detail': MeetingsNotHeld.DETAIL}, status=status.HTTP_400_BAD_REQUEST)

    if isinstance(exc, (TeamRoleRefused, DisciplineRefused)):
        return Response({'code': 'role_refused', 'detail': str(exc)}, status=status.HTTP_400_BAD_REQUEST)

    if isinstance(exc, WorkspaceSetupRequired):
        return Response(
            {'code': 'workspace_setup_required', 'detail': WorkspaceSetupRequired.DETAIL},
            status=status.HTTP_409_CONFLICT,
        )

    if isinstance(exc, WorkspaceExpired):
        from apps.billing.quota_resolution import describe_refusal

        return Response(
            {'code': exc.code, 'detail': describe_refusal(exc), 'plan_slug': exc.plan_slug},
            status=status.HTTP_402_PAYMENT_REQUIRED,
        )

    if isinstance(exc, WriteBlockedPastDue):
        from apps.billing.quota_resolution import PAST_DUE_DETAIL

        return Response(
            {
                'code': exc.code,
                'detail': PAST_DUE_DETAIL,
                'plan_slug': exc.plan_slug,
                'days_past_due': exc.days_past_due,
            },
            status=status.HTTP_402_PAYMENT_REQUIRED,
        )

    if isinstance(exc, QuotaExceeded):
        from apps.billing.quota_resolution import quota_402_payload

        request = context.get('request') if context else None
        return Response(
            quota_402_payload(exc.result, user=getattr(request, 'user', None)),
            status=status.HTTP_402_PAYMENT_REQUIRED,
        )

    # A protected foreign key is the database refusing a delete, not
    # the server falling over. DRF has no mapping for it, so without
    # this it reaches the client as a 500 and reads as a broken
    # button. Views that can say something specific about *their*
    # obstacle raise their own 409 first (see
    # `ProjectDeletionService`); this is the net for the rest.
    if isinstance(exc, (ProtectedError, RestrictedError)):
        return _protected_relation_response(exc)

    response = drf_exception_handler(exc, context)

    # Truly unhandled — DRF returns None and Django would emit a bare 500
    # (a debug page in dev, an opaque error in prod). Log it under a
    # reference and return a safe, structured 500 instead.
    if response is None:
        return _server_error_response(exc)

    # Every 5xx carries a reference id so the user has something concrete
    # to quote and we can trace their exact failure. The raw cause is never
    # echoed to the client (it can hold internals) — it lives in the log
    # under this same id, which is the bridge back to "the actual error".
    if response.status_code >= 500 and isinstance(response.data, dict):
        reference = getattr(exc, 'error_reference', None)
        if reference is None:
            reference = new_error_reference()
            logger.warning(
                '5xx %s [ref=%s]: %s', type(exc).__name__, reference, exc,
            )
        response.data.setdefault('error_id', reference)

    # A 4xx the client has to act on carries more than a sentence:
    # which records block a delete, and under what code. DRF renders
    # only `detail`, so lift those onto the payload — same bargain as
    # `error_reference` above, and the reason both live on the
    # exception rather than in a per-view Response.
    blocked_by = getattr(exc, 'blocked_by', None)
    if blocked_by is not None and isinstance(response.data, dict):
        response.data.setdefault('code', exc.get_codes())
        response.data.setdefault('blocked_by', blocked_by)

    return response


def _server_error_response(exc: Exception) -> Response:
    """Structured stand-in for an unhandled exception's bare 500 — a safe
    message, a code, and a logged reference id (the raw cause stays in the
    log, never on the wire)."""
    reference = new_error_reference()
    logger.exception('unhandled exception [ref=%s]', reference)
    return Response(
        {
            'detail': GENERIC_UPSTREAM_MESSAGE,
            'code': 'internal_error',
            'error_id': reference,
        },
        status=status.HTTP_500_INTERNAL_SERVER_ERROR,
    )


def _protected_relation_response(
    exc: ProtectedError | RestrictedError,
) -> Response:
    """409 for a delete the database refused because something still
    points at the row. Names the blocking models so the client can be
    specific, and never echoes the row contents."""
    blocking = (
        getattr(exc, 'protected_objects', None)
        or getattr(exc, 'restricted_objects', None)
        or ()
    )
    counts: dict[str, int] = {}
    for obj in blocking:
        counts[obj._meta.label_lower] = counts.get(obj._meta.label_lower, 0) + 1
    return Response(
        {
            'detail': (
                "This can't be deleted because other records still refer "
                'to it.'
            ),
            'code': 'protected_relation',
            'blocked_by': [
                {'model': label, 'count': count}
                for label, count in sorted(counts.items())
            ],
        },
        status=status.HTTP_409_CONFLICT,
    )
