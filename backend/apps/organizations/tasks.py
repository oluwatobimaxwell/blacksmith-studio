"""Celery tasks for organizations — email delivery.

Tasks are thin: they re-fetch the row by id, build the right email
class, and dispatch. Keeping the work outside the request cycle so a
slow SMTP doesn't block API responses.
"""

from __future__ import annotations

import logging

from celery import shared_task

from apps.organizations.emails import (
    EnrollmentAcceptedEmail,
    EnrollmentInviteEmail,
    EnrollmentRevokedEmail,
    ManagerInviteAcceptedEmail,
    ManagerInviteEmail,
    ManagerRevokedEmail,
)
from apps.organizations.models import (
    Enrollment,
    OrganizationManager,
)
from apps.organizations.workspace import Workspace

logger = logging.getLogger(__name__)


def _audit_academy_event(*, user, event, context: dict) -> None:
    """Fold an academy email into `apps.notifications` for inbox +
    audit visibility. Skipped for pre-account invites (user is None);
    once the invite is accepted and bound to a CustomUser, subsequent
    events fold in normally."""
    if user is None:
        return
    try:
        from apps.notifications.services import NotificationDispatcher
    except ImportError:
        return
    try:
        NotificationDispatcher().dispatch(
            user=user,
            event=event,
            subject_id=context.get('subject_id', ''),
            context=context,
        )
    except Exception:  # noqa: BLE001
        logger.exception(
            'notifications fold failed for event=%s user=%s',
            event, getattr(user, 'pk', None),
        )


# ── manager email tasks ────────────────────────────────────────────────

def _academy_ctx(*, recipient, subject_id: str) -> dict:
    return {
        'subject_id': subject_id,
        'organization_id': str(recipient.organization_id or ''),
        'organization_name': getattr(recipient.organization, 'name', ''),
    }


@shared_task
def send_manager_invite_email(manager_id: str, invited_by_id: str = '') -> None:
    manager = OrganizationManager.objects.select_related(
        'organization', 'user',
    ).filter(pk=manager_id).first()
    if manager is None or not manager.invite_token:
        return
    from apps.notifications.enums import NotificationEvent
    # Audit FIRST so the ledger entry + inbox row land even when
    # SMTP is down. `_audit_academy_event` swallows its own errors.
    _audit_academy_event(
        user=manager.user,
        event=NotificationEvent.ACADEMY_MANAGER_INVITED,
        context=_academy_ctx(
            recipient=manager, subject_id=f'mgr-invite:{manager.pk}',
        ),
    )
    ManagerInviteEmail(
        recipient=manager,
        invite_url=Workspace(manager.organization).manager_invite_url(manager.invite_token),
    ).send()


@shared_task
def send_manager_invite_accepted_email(manager_id: str) -> None:
    manager = OrganizationManager.objects.select_related(
        'organization', 'user',
    ).filter(pk=manager_id).first()
    if manager is None:
        return
    from apps.notifications.enums import NotificationEvent
    _audit_academy_event(
        user=manager.user,
        event=NotificationEvent.ACADEMY_MANAGER_INVITE_ACCEPTED,
        context=_academy_ctx(
            recipient=manager, subject_id=f'mgr-accept:{manager.pk}',
        ),
    )
    ManagerInviteAcceptedEmail(
        recipient=manager,
        org_url=Workspace(manager.organization).url(),
    ).send()


@shared_task
def send_manager_revoked_email(manager_id: str) -> None:
    manager = OrganizationManager.objects.select_related(
        'organization', 'user',
    ).filter(pk=manager_id).first()
    if manager is None:
        return
    from apps.notifications.enums import NotificationEvent
    _audit_academy_event(
        user=manager.user,
        event=NotificationEvent.ACADEMY_MANAGER_REVOKED,
        context=_academy_ctx(
            recipient=manager, subject_id=f'mgr-revoke:{manager.pk}',
        ),
    )
    ManagerRevokedEmail(recipient=manager).send()


# ── enrollment email tasks ─────────────────────────────────────────────

@shared_task
def send_enrollment_invite_email(enrollment_id: str, invited_by_id: str = '') -> None:
    enrollment = Enrollment.objects.select_related(
        'organization', 'user',
    ).prefetch_related('invited_projects__project').filter(pk=enrollment_id).first()
    if enrollment is None or not enrollment.invite_token:
        return
    from apps.notifications.enums import NotificationEvent
    _audit_academy_event(
        user=enrollment.user,
        event=NotificationEvent.ACADEMY_ENROLLMENT_INVITED,
        context=_academy_ctx(
            recipient=enrollment, subject_id=f'enr-invite:{enrollment.pk}',
        ),
    )
    EnrollmentInviteEmail(
        recipient=enrollment,
        invite_url=Workspace(enrollment.organization).enrollment_invite_url(enrollment.invite_token),
    ).send()


@shared_task
def send_enrollment_accepted_email(enrollment_id: str) -> None:
    enrollment = Enrollment.objects.select_related(
        'organization', 'user',
    ).filter(pk=enrollment_id).first()
    if enrollment is None:
        return
    from apps.notifications.enums import NotificationEvent
    _audit_academy_event(
        user=enrollment.user,
        event=NotificationEvent.ACADEMY_ENROLLMENT_ACCEPTED,
        context=_academy_ctx(
            recipient=enrollment, subject_id=f'enr-accept:{enrollment.pk}',
        ),
    )
    EnrollmentAcceptedEmail(recipient=enrollment).send()


@shared_task
def send_enrollment_revoked_email(enrollment_id: str) -> None:
    enrollment = Enrollment.objects.select_related(
        'organization', 'user',
    ).filter(pk=enrollment_id).first()
    if enrollment is None:
        return
    from apps.notifications.enums import NotificationEvent
    _audit_academy_event(
        user=enrollment.user,
        event=NotificationEvent.ACADEMY_ENROLLMENT_REVOKED,
        context=_academy_ctx(
            recipient=enrollment, subject_id=f'enr-revoke:{enrollment.pk}',
        ),
    )
    EnrollmentRevokedEmail(recipient=enrollment).send()
