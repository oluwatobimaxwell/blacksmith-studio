"""Resolve a person reference named in a chat/voice command to a task
assignee, aware of who is enrolled on the project vs merely in its org.

An agent shouldn't have to pick the right numeric id out of a roster
that also lists the owner and every teammate. Instead a tool passes
through whatever the user said — `"me"`, a name, an email, or an id —
and this service decides authoritatively:

  - active project member  → assign to them (`user_id`)
  - in the org, not on this project → `not_enrolled` (agent informs;
    adding a member is a separate org-admin act)
  - more than one match     → `ambiguous` (agent asks which)
  - nobody matches          → `not_found`
"""

from __future__ import annotations

from dataclasses import dataclass
from typing import TYPE_CHECKING

if TYPE_CHECKING:
    from apps.projects.models import Project
    from apps.users.models import CustomUser

_SELF_ALIASES = frozenset(
    {'me', 'self', 'myself', 'current_user', 'current user'},
)


@dataclass(frozen=True)
class AssigneeResolution:
    """Outcome of resolving one assignee reference.

    `unspecified` means the caller passed nothing and should apply its
    own default. A resolved member carries `user_id`. Every other case
    carries a `reason` + a user-facing `message` for the agent to relay.
    """

    user_id: str | None = None
    unspecified: bool = False
    reason: str = ''
    message: str = ''

    @property
    def is_member(self) -> bool:
        return self.user_id is not None


class AssigneeResolver:
    def resolve(
        self, *, acting_user: 'CustomUser', project: 'Project | None', raw,
    ) -> AssigneeResolution:
        value = ('' if raw is None else str(raw)).strip()
        if not value:
            return AssigneeResolution(unspecified=True)
        if value.lower() in _SELF_ALIASES:
            return AssigneeResolution(user_id=str(acting_user.id))
        if project is None:
            return AssigneeResolution(
                reason='no_project',
                message='No project is in scope, so I can\'t look up who '
                'that is. Open the project first.',
            )

        members = self._matching_members(project, value)
        if len(members) == 1:
            return AssigneeResolution(user_id=str(members[0].user_id))
        if len(members) > 1:
            names = ', '.join(_display_name(m.user) for m in members)
            return AssigneeResolution(
                reason='ambiguous',
                message=f'More than one person on this project matches '
                f'"{value}" ({names}). Which one did you mean?',
            )

        org_user = self._matching_org_user(project, value)
        if org_user is not None:
            return AssigneeResolution(
                reason='not_enrolled',
                message=f'{_display_name(org_user)} is in your organization '
                'but not on this project, so I can\'t assign work to them '
                'here. An admin would need to add them to the project '
                'first.',
            )
        return AssigneeResolution(
            reason='not_found',
            message=f'I couldn\'t find anyone matching "{value}" on this '
            'project. Use a teammate\'s name from the roster, or "me".',
        )

    @staticmethod
    def _matching_members(project: 'Project', value: str) -> list:
        return [
            m
            for m in project.memberships.filter(removed_at__isnull=True)
            .select_related('user')
            if _user_matches(m.user, value)
        ]

    @staticmethod
    def _matching_org_user(project: 'Project', value: str):
        if project.organization_id is None:
            return None
        from apps.organizations.enums import EnrollmentStatus
        from apps.organizations.models import Enrollment

        for enrollment in (
            Enrollment.objects
            .filter(
                organization_id=project.organization_id,
                status=EnrollmentStatus.ACTIVE,
            )
            .select_related('user')
        ):
            if _user_matches(enrollment.user, value):
                return enrollment.user
        return None


def _user_matches(user: 'CustomUser', value: str) -> bool:
    """Whether `value` (an id, email, or name) points at `user`."""
    needle = value.strip().lower()
    if not needle:
        return False
    if needle == str(user.pk):
        return True
    email = (user.email or '').lower()
    if email and (needle == email or needle == email.split('@')[0]):
        return True
    first = (user.first_name or '').strip().lower()
    last = (user.last_name or '').strip().lower()
    full = f'{first} {last}'.strip()
    return needle in {first, last, full} and needle != ''


def _display_name(user: 'CustomUser') -> str:
    full = f'{user.first_name or ""} {user.last_name or ""}'.strip()
    return full or (user.email or '').split('@')[0] or f'user #{user.pk}'
