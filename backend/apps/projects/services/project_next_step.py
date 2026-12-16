"""The one thing a person should do next on a project."""

from __future__ import annotations

from typing import TYPE_CHECKING

from apps.projects.models import ProjectMembership, SetupStatus
from apps.projects.services.next_step import NextStep

if TYPE_CHECKING:
    from apps.users.models import CustomUser

    from apps.projects.models import Project


class ProjectNextStep:
    """Where a project stands for one person, as a single stage:
    first conversation, then plan review, then the first sprint, then
    sprints.

    Nothing recorded this before, so every surface guessed from its own
    fields: the project card read `setup_status`, the home offered
    sprint questions with no sprint, and the empty sprint pages assumed
    a sprint had already closed.

    Read per person because the first two stages are: each member has
    their own interview and plan.
    """

    def for_user(
        self,
        project: 'Project',
        user: 'CustomUser | None',
        *,
        membership: ProjectMembership | None = None,
    ) -> NextStep:
        user = user or project.user
        membership = membership or self._membership(project, user)
        if membership is None and (user.pk != project.user_id or project.is_managed):
            # Someone looking in without a seat (an org admin, or the
            # manager who owns a managed project) sees the project where
            # the person doing its work has it.
            from apps.projects.services.project_workers import ProjectWorkers

            user = ProjectWorkers.primary_or_manager(project)
            membership = self._membership(project, user)
        if not self._has_finished_setup(project, user, membership):
            if self._has_draft_plan(project, user):
                return NextStep.PLAN_REVIEW
            return NextStep.FIRST_CONVERSATION
        return self._sprint_stage(project)

    @staticmethod
    def _membership(project, user) -> ProjectMembership | None:
        return (
            ProjectMembership.objects.active()
            .filter(project=project, user=user)
            .first()
        )

    @staticmethod
    def _has_finished_setup(project, user, membership) -> bool:
        # The owner's membership is stamped onboarded when the project
        # is created, so for them only the project's setup says whether
        # the plan was accepted.
        if project.user_id == getattr(user, 'pk', None) or project.is_managed:
            return project.setup_status == SetupStatus.COMPLETE
        return bool(membership and membership.onboarding_completed_at)

    @staticmethod
    def _has_draft_plan(project, user) -> bool:
        from apps.ai.models import DevelopmentPlan, PlanStatus

        return DevelopmentPlan.objects.filter(
            project=project, user=user, status=PlanStatus.DRAFT,
        ).exists()

    @staticmethod
    def _sprint_stage(project) -> NextStep:
        from apps.sprints.models import Sprint, SprintStatus

        statuses = set(
            Sprint.objects
            .filter(project=project)
            .exclude(status=SprintStatus.DRAFT)
            .values_list('status', flat=True)
            .distinct(),
        )
        if statuses & {SprintStatus.ACTIVE, SprintStatus.PLANNED}:
            return NextStep.SPRINT_RUNNING
        if statuses:
            return NextStep.BETWEEN_SPRINTS
        return NextStep.FIRST_SPRINT
