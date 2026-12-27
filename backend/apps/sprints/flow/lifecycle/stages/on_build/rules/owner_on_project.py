"""`OwnerOnProject` — a ticket moves to Build only while its owner can still reach the project. Leaving a project keeps
their tickets assigned to them, so work never starts in the name of somebody who has gone."""

from __future__ import annotations

from apps.projects.access import ProjectAccess
from apps.sprints.flow.lifecycle.moves.flow_step import FlowStep
from apps.sprints.flow.lifecycle.rules.base_rule import BaseRule
from apps.sprints.services.exceptions import TaskMutationError


class OwnerOnProject(BaseRule):
    readiness = True

    @staticmethod
    def reaches(task) -> bool:
        """Whether the ticket's owner can still reach its project: False with no owner."""
        owner = task.assignee_user
        return owner is not None and ProjectAccess.projects_for(owner).filter(pk=task.sprint.project_id).exists()

    def check(self, step: FlowStep) -> None:
        if step.task.assignee_user is not None and not self.reaches(step.task):
            raise TaskMutationError(
                'Its owner is no longer on this project. Give it a new owner before it moves to Build.'
            )
