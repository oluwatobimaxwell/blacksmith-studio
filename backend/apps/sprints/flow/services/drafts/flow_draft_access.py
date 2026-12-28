"""`FlowDraftAccess` — what writing or approving a ticket's part asks first: Flow is on, the person is the ticket's owner
or manages the project, and the ticket is in the part's stage. Locks the ticket for the change."""

from __future__ import annotations

from apps.sprints.flow.lifecycle.drafts import BaseDraft, DraftRegistry
from apps.sprints.flow.services.flow_entry import FlowEntry
from apps.sprints.flow.services.flow_mode import FlowMode
from apps.sprints.models import Task, TaskStatus
from apps.sprints.services.actor import ActorContext
from apps.sprints.services.exceptions import TaskMutationError
from apps.sprints.services.tasks.task_ownership import TaskOwnership


class FlowDraftAccess:
    @staticmethod
    def open(actor: ActorContext, task: Task, part: str, *, doing: str) -> BaseDraft:
        """The part's draft, in a transaction the caller holds; `doing` says what is refused, such as "approved"."""
        draft = DraftRegistry.of(part)
        FlowMode.require(task.sprint.project)
        TaskOwnership.require(actor.user, task)
        FlowEntry.lock(task)
        task.refresh_from_db()
        if task.status != draft.stage:
            raise TaskMutationError(
                f'The {draft.label} is {doing} while the ticket is in {TaskStatus(draft.stage).label}.'
            )
        return draft
