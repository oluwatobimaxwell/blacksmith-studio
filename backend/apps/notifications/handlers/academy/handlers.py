"""Audit-only handlers for academy (organisations) events.

Existing senders (`apps.organizations.emails`) keep shipping the
actual emails. These handlers write the inbox + audit receipt only.
Pre-account invite emails (recipient is `invited_email`, not a
CustomUser) are intentionally NOT folded — the dispatcher requires
a user. Those keep going direct-only until the invite is accepted
and bound to a CustomUser."""

from __future__ import annotations

from typing import Any

from apps.notifications.enums import NotificationCategory
from apps.notifications.enums import NotificationEvent
from apps.notifications.utils.links import app_base
from apps.notifications.utils.project_urls import ProjectUrls
from apps.notifications.handlers.audit_only_base import AuditOnlyNotification
from apps.notifications.handlers.registry import register_handler


def _academy_url(org_id: str = '') -> str:
    base = app_base()
    return f'{base}/academy/{org_id}' if org_id else f'{base}/academy'


@register_handler
class AcademyManagerInvitedNotification(AuditOnlyNotification):
    event = NotificationEvent.ACADEMY_MANAGER_INVITED
    category = NotificationCategory.ACADEMY

    @classmethod
    def prerender(cls, *, user, context: dict[str, Any]) -> dict[str, str]:
        org = context.get('organization_name') or 'an organisation'
        return {
            'title': f'You were invited to manage {org}',
            'body': (
                'Accept the invite to take a manager seat in this '
                'academy organisation.'
            ),
            'action_url': _academy_url(str(context.get('organization_id') or '')),
        }


@register_handler
class AcademyManagerInviteAcceptedNotification(AuditOnlyNotification):
    event = NotificationEvent.ACADEMY_MANAGER_INVITE_ACCEPTED
    category = NotificationCategory.ACADEMY

    @classmethod
    def prerender(cls, *, user, context: dict[str, Any]) -> dict[str, str]:
        org = context.get('organization_name') or 'the organisation'
        return {
            'title': f'Welcome to {org}',
            'body': 'Your manager invite was accepted — you can now manage the academy.',
            'action_url': _academy_url(str(context.get('organization_id') or '')),
        }


@register_handler
class AcademyManagerRevokedNotification(AuditOnlyNotification):
    event = NotificationEvent.ACADEMY_MANAGER_REVOKED
    category = NotificationCategory.ACADEMY

    @classmethod
    def prerender(cls, *, user, context: dict[str, Any]) -> dict[str, str]:
        org = context.get('organization_name') or 'the organisation'
        return {
            'title': f'Manager access to {org} removed',
            'body': 'Your manager role on this academy organisation has ended.',
            'action_url': _academy_url(),
        }


@register_handler
class AcademyEnrollmentInvitedNotification(AuditOnlyNotification):
    event = NotificationEvent.ACADEMY_ENROLLMENT_INVITED
    category = NotificationCategory.ACADEMY

    @classmethod
    def prerender(cls, *, user, context: dict[str, Any]) -> dict[str, str]:
        org = context.get('organization_name') or 'an academy'
        return {
            'title': f'You were enrolled in {org}',
            'body': 'Accept the enrolment to join this academy as a learner.',
            'action_url': _academy_url(str(context.get('organization_id') or '')),
        }


@register_handler
class AcademyEnrollmentAcceptedNotification(AuditOnlyNotification):
    event = NotificationEvent.ACADEMY_ENROLLMENT_ACCEPTED
    category = NotificationCategory.ACADEMY

    @classmethod
    def prerender(cls, *, user, context: dict[str, Any]) -> dict[str, str]:
        org = context.get('organization_name') or 'the academy'
        return {
            'title': f'Welcome to {org}',
            'body': 'Your enrolment is active — your projects are now visible to managers.',
            'action_url': _academy_url(str(context.get('organization_id') or '')),
        }


@register_handler
class AcademyEnrollmentRevokedNotification(AuditOnlyNotification):
    event = NotificationEvent.ACADEMY_ENROLLMENT_REVOKED
    category = NotificationCategory.ACADEMY

    @classmethod
    def prerender(cls, *, user, context: dict[str, Any]) -> dict[str, str]:
        org = context.get('organization_name') or 'the academy'
        return {
            'title': f'Enrolment in {org} ended',
            'body': 'Your enrolment in this academy has been ended.',
            'action_url': _academy_url(),
        }


@register_handler
class ProjectMemberAssignedNotification(AuditOnlyNotification):
    event = NotificationEvent.PROJECT_MEMBER_ASSIGNED
    category = NotificationCategory.ACADEMY

    @classmethod
    def prerender(cls, *, user, context: dict[str, Any]) -> dict[str, str]:
        project = context.get('project_name') or 'a project'
        org = context.get('organization_name') or 'your organisation'
        return {
            'title': f'You were added to {project}',
            'body': (
                f'An admin at {org} added you to this project. '
                'Open it to pick your focus and meet your EM.'
            ),
            'action_url': ProjectUrls.for_context(context).home(),
        }
