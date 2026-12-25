"""`FlowMover` — the one way a Flow ticket moves: `FlowMachine` decides and sets the status, `TaskStatusWrite` saves
it. The caller holds the board's lock (`FlowEntry.lock`).

Only switching a project between Sprints and Flow sets a status without it: those tickets cross between the two
modes' statuses, and the machine has Flow's alone."""

from __future__ import annotations

from apps.sprints.flow.lifecycle.machine.flow_machine import FlowMachine
from apps.sprints.flow.lifecycle.moves.flow_move import FlowMove
from apps.sprints.flow.lifecycle.status_change.task_status_write import TaskStatusWrite
from apps.sprints.models import Task, TaskStatus
from apps.sprints.services.exceptions import TaskMutationError


class FlowMover:
    def move(self, move: FlowMove, status: str) -> Task:
        task = move.task
        previous = task.status
        self.place(move, status)
        return TaskStatusWrite().write(
            task,
            previous=previous,
            actor=move.actor,
            completion_note=move.completion_note,
            closing_merged=move.closing_merged,
            merge_warning=move.merge_warning,
        )

    @staticmethod
    def place(move: FlowMove, status: str) -> None:
        """The move through the machine, its status set and not saved: for a caller with a write of its own, as
        restoring a ticket and promoting drafts have."""
        task = move.task
        if not FlowMachine.takes(status):
            raise TaskMutationError(f'Flow has no {TaskStatus(status).label} column, so a ticket cannot move there.')
        if FlowMachine.takes(task.status):
            FlowMachine(task).go(move, status)
        else:
            FlowMachine.arrive(move, status)
