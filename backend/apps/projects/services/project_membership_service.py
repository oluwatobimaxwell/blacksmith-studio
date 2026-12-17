"""`ProjectMembershipService` — assign/remove people on a project.

Assignment is an org-admin act (no self-serve join): the target must
hold an active enrollment in the project's organization, and the
project must live in a team org — personal-org projects stay
single-user. Removal stamps `removed_at`; the row is kept so the
member's history (and future curriculum) survives, and re-assignment
reactivates it instead of creating a duplicate.
"""

from __future__ import annotations

import logging
from typing import TYPE_CHECKING, Any, Iterable

from django.db import IntegrityError, transaction
from django.utils import timezone

from apps.projects.models import Project, ProjectMembership
from apps.projects.services.join_refused import JoinRefused
from utils.refusal import Refusal

if TYPE_CHECKING:
    from apps.users.models import CustomUser


class MembershipError(Refusal):
    """Base for assignment/removal failures."""


class ProjectNotInTeamOrg(MembershipError):
    pass


class UserNotEnrolled(MembershipError):
    pass


class AlreadyMember(MembershipError):
    pass


class CannotRemoveOwner(MembershipError):
    pass


class ProjectTakesNoMembers(MembershipError):
    pass


logger = logging.getLogger(__name__)

class ProjectMembershipService:
    @transaction.atomic
    def assign(
        self, *, project: Project, user: 'CustomUser',
    ) -> ProjectMembership:
        from apps.organizations.enums import EnrollmentStatus
        from apps.organizations.models import Enrollment

        if not project.organization.has_members:
            from utils.capabilities.workspace_members import NO_MEMBERS_REASON

            raise ProjectTakesNoMembers(NO_MEMBERS_REASON)

        # The invariant is enrollment-based: only workspaces with an
        # active enrollment for the target user can host them as a
        # project member. Auto-created workspaces (owner-only, no
        # enrollments) naturally reject foreign assignments here.
        enrolled = Enrollment.objects.filter(
            organization=project.organization,
            user=user,
            status=EnrollmentStatus.ACTIVE,
        ).exists()
        if not enrolled:
            raise UserNotEnrolled(
                'The user must be an active member of the organization first.',
            )
        if ProjectMembership.objects.active().filter(
            project=project, user=user,
        ).exists():
            raise AlreadyMember('The user is already on this project.')
        try:
            membership = self._reactivate_or_create(project, user)
        except IntegrityError as exc:
            # Concurrent assign for the same (project, user) — the
            # loser of the race hits the partial unique constraint.
            raise AlreadyMember('The user is already on this project.') from exc
        self._add_to_project_channels(project, user)
        self._notify_assigned(membership)
        return membership

    @staticmethod
    def _add_to_project_channels(project: Project, user: 'CustomUser') -> None:
        """Channels are the shared team space — a new member joins all
        of the project's channels so the conversation queryset surfaces
        them."""
        from apps.ai.services.channel_membership import ProjectChannelMembership

        ProjectChannelMembership.add_member_to_project_channels(
            project=project, user=user,
        )

    def remove(self, membership: ProjectMembership) -> ProjectMembership:
        if membership.user_id == membership.project.user_id:
            raise CannotRemoveOwner(
                'The project owner cannot be removed from their project.',
            )
        if membership.removed_at is None:
            membership.removed_at = timezone.now()
            membership.save(update_fields=['removed_at', 'updated_at'])
            self.cascade_removal(
                project=membership.project, user=membership.user,
            )
        return membership

    @staticmethod
    def cascade_removal(*, project: Project, user: 'CustomUser') -> None:
        """Downstream cleanup for a soft-removed project membership.
        Called from both per-project remove and the org-level
        enrollment-revoke cascade so ex-members lose the shared team
        space and the repo they were granted push access to. Channel
        eviction is synchronous (local DB); repo revoke is async
        (GitHub API, deferred to on_commit)."""
        from django.db import transaction

        from apps.ai.services.channel_membership import ProjectChannelMembership

        ProjectChannelMembership.remove_member_from_project_channels(
            project=project, user=user,
        )
        # GitHub API call — defer so it doesn't run inside the txn
        # (nothing rolls back the outbound call if the txn aborts).
        from apps.github.tasks import revoke_project_repo_access

        transaction.on_commit(
            lambda: revoke_project_repo_access.delay(
                str(project.pk), user.pk,
            )
        )

    @staticmethod
    def off_roster(*, project_id: Any, user_ids: Iterable[int]) -> set[int]:
        """The people among `user_ids` who are not active members of the project: work can only be handed to
        someone on its roster."""
        wanted = set(user_ids)
        if not wanted:
            return set()
        on = ProjectMembership.objects.active().filter(project_id=project_id, user_id__in=wanted)
        return wanted - set(on.values_list('user_id', flat=True))

    @staticmethod
    def has_finished_joining(*, project: Project, user: 'CustomUser') -> bool:
        """Set up and through their own join. The project's setup alone
        says nothing about a member who joined after it."""
        from apps.projects.models import SetupStatus

        return project.setup_status == SetupStatus.COMPLETE and ProjectMembership.objects.active().filter(
            project=project, user=user, onboarding_completed_at__isnull=False,
        ).exists()

    @classmethod
    def open_to_team(cls, project: Project) -> None:
        """A new project in a team's workspace, set up as it is made, as a team meets no EM. A join that is refused
        is logged rather than raised: the project is made, and its setup page finishes it."""
        from apps.projects.services.project_identity_service import ProjectIdentityService

        if not ProjectIdentityService.is_team(project.organization):
            return
        try:
            cls.join_directly(project=project, user=project.user)
        except JoinRefused:
            logger.warning('Nobody could join team project %s; its setup page finishes it.', project.pk, exc_info=True)

    @classmethod
    def join_directly(cls, *, project: Project, user: 'CustomUser') -> None:
        """Through their join with no interview, as a team's member is. Nothing when they have already. A product that
        sets people up its own way does it on `member_joining`, and may raise `JoinRefused`."""
        from apps.projects.models import SetupStatus
        from apps.projects.signals import member_joining

        if cls.has_finished_joining(project=project, user=user):
            return
        member_joining.send(sender=ProjectMembershipService, project=project, user=user)
        if cls.has_finished_joining(project=project, user=user):
            return
        if project.setup_status != SetupStatus.COMPLETE:
            project.setup_status = SetupStatus.COMPLETE
            project.save(update_fields=['setup_status', 'updated_at'])
        cls.complete_onboarding(project=project, user=user)

    @staticmethod
    def complete_onboarding(*, project: Project, user: 'CustomUser') -> None:
        """Stamp the caller's membership onboarded. Idempotent; no-op
        when the row is already stamped or absent."""
        from apps.projects.signals import member_setup_completed

        member_setup_completed.send(sender=ProjectMembershipService, project=project, user=user)
        updated = ProjectMembership.objects.active().filter(
            project=project, user=user, onboarding_completed_at__isnull=True,
        ).update(onboarding_completed_at=timezone.now())
        if updated:
            # Give the new teammate access to the shared repo. Async +
            # idempotent — no-ops until both owner and member have
            # connected GitHub, re-driven on connect.
            from django.db import transaction

            from apps.github.tasks import grant_project_repo_access

            transaction.on_commit(
                lambda: grant_project_repo_access.delay(
                    str(project.pk), user.pk,
                )
            )

    @staticmethod
    def _reactivate_or_create(
        project: Project, user: 'CustomUser',
    ) -> ProjectMembership:
        # Re-assignment revives the removed row so per-member history
        # keyed to the membership stays attached.
        removed = (
            ProjectMembership.objects
            .filter(project=project, user=user, removed_at__isnull=False)
            .order_by('-created_at')
            .first()
        )
        if removed is not None:
            removed.removed_at = None
            removed.save(update_fields=['removed_at', 'updated_at'])
            return removed
        return ProjectMembership.objects.create(project=project, user=user)

    @staticmethod
    def _notify_assigned(membership: ProjectMembership) -> None:
        from apps.notifications.enums import NotificationEvent
        from apps.notifications.services import NotificationService

        NotificationService().notify(
            user=membership.user,
            event=NotificationEvent.PROJECT_MEMBER_ASSIGNED,
            context={
                'project_id': membership.project_id,
                'project_name': membership.project.name,
                'organization_name': membership.project.organization.name,
            },
        )
