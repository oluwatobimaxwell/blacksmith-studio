"""`DeliverySwitch` — a project moving between Sprints and Flow, chosen in its Work settings."""

from __future__ import annotations

from django.db import transaction

from apps.projects.access import ProjectAccess
from apps.projects.models import DeliveryMode, Project
from apps.sprints.services.actor import ActorContext
from apps.sprints.services.exceptions import SprintTransitionError, TaskMutationError
from apps.sprints.flow.services.switch.switch_direction import SwitchDirection
from apps.sprints.flow.services.switch.switch_plan import SwitchPlan
from apps.sprints.flow.services.switch.switch_plan_changed import SwitchPlanChanged
from apps.sprints.flow.services.switch.to_flow import ToFlow
from apps.sprints.flow.services.switch.to_sprints import ToSprints


class DeliverySwitch:
    """Somebody who plans the project's work moves it to the other mode, after a preview of every change, and only to
    the mode and the changes that preview showed. Only a professional project that is not a blueprint's may move. The
    switch is one transaction under the project's work fence, and running agent sessions are left alone."""

    #: The direction a project takes, by the mode it runs in now.
    DIRECTIONS: dict[str, type[SwitchDirection]] = {DeliveryMode.SPRINT: ToFlow, DeliveryMode.FLOW: ToSprints}

    def preview(self, *, user, project: Project) -> SwitchPlan:
        """What the switch would change, or only why it is refused, then nothing is read."""
        refusal = self.refusal(user, project)
        if refusal:
            return SwitchPlan(to=self._direction(project).TO, refusal=refusal)
        return self._direction(project).plan(project)

    @transaction.atomic
    def switch(self, *, actor: ActorContext, project: Project, to: str, revision: str) -> SwitchPlan:
        """Move the project to `to`, making the changes of the preview `revision` names, under the work fence
        (`WorkFence`). Already in `to`: nothing to do, as when a confirmation is sent twice. A plan that changed since
        the preview raises `SwitchPlanChanged` with the plan as it is now, and nothing is switched."""
        from apps.sprints.services.work_fence import WorkFence

        WorkFence.hold_for(project)
        if project.delivery_mode == to:
            return SwitchPlan(to=to)
        refusal = self.refusal(actor.user, project)
        if refusal:
            raise TaskMutationError(refusal)
        direction = self._direction(project)
        plan = direction.plan(project)
        if plan.revision != revision:
            raise SwitchPlanChanged(plan)
        try:
            direction.apply(actor=actor, project=project, plan=plan)
        except SprintTransitionError as exc:
            raise TaskMutationError(str(exc)) from exc
        return plan

    @staticmethod
    def refusal(user, project: Project) -> str:
        if not ProjectAccess.can_manage_sprints(user, project):
            return "Only somebody who plans the project's work can change how it runs."
        if project.is_blueprint_project:
            return 'A blueprint project runs in sprints.'
        if not project.is_professional:
            return 'A learning project runs in sprints.'
        return ''

    def _direction(self, project: Project) -> SwitchDirection:
        return self.DIRECTIONS[project.delivery_mode]()
