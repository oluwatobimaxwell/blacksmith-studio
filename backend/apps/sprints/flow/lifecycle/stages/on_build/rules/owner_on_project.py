"""`OwnerOnProject` — a ticket moves to Build only while its owner can still reach the project. Leaving a project keeps
their tickets assigned to them, so work never starts in the name of somebody who has gone."""

from __future__ import annotations

from apps.projects.access import ProjectAccess
from apps.sprints.flow.lifecycle.moves.flow_step import FlowStep
from apps.sprints.flow.lifecycle.rules.base_rule import BaseRule
from apps.sprints.services.exceptions import TaskMutationError


class OwnerOnProject(BaseRule):
    readiness = True

    def check(self, step: FlowStep) -> None:
        owner = step.task.assignee_user
        if owner is not None and not ProjectAccess.projects_for(owner).filter(pk=step.task.sprint.project_id).exists():
            raise TaskMutationError(
                'Its owner is no longer on this project. Give it a new owner before it moves to Build.'
            )
