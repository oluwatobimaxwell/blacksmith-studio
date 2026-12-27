"""`FlowDraftWriter` — a ticket's intent or spec written: by the planning agent from the ticket's chat, or by a person.
Written while the ticket is in the part's stage, by its owner or whoever manages the project. A change takes back an
approval it had, and settles the stage actions waiting for it."""

from __future__ import annotations

from django.db import transaction

from apps.sprints.flow.lifecycle.actions.flow_agent_runs import FlowAgentRuns
from apps.sprints.flow.lifecycle.live.flow_lifecycle_live import FlowLifecycleLive
from apps.sprints.flow.services.drafts.flow_draft_access import FlowDraftAccess
from apps.sprints.flow.services.drafts.flow_draft_reviews import FlowDraftReviews
from apps.sprints.models import Task
from apps.sprints.services.actor import ActorContext
from apps.sprints.services.exceptions import TaskMutationError


class FlowDraftWriter:
    @transaction.atomic
    def write(self, *, actor: ActorContext, task: Task, part: str, text: str) -> Task:
        draft = FlowDraftAccess.open(actor, task, part, doing='written')
        if not (text or '').strip():
            raise TaskMutationError(f'Write the {draft.label}.')
        draft.write(task, text.strip(), actor=actor)
        FlowDraftReviews.redrafted(task, part)
        FlowLifecycleLive().drafted(task, part)
        transaction.on_commit(lambda: FlowAgentRuns().ticket_changed(task))
        return task
