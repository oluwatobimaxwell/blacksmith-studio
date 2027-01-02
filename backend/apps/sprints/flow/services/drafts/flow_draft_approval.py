"""`FlowDraftApproval` — a person approves a ticket's intent or spec: its owner, or whoever manages the project. With
the project's "move on when approved" on, or on an automatic stage, the ticket then moves on by itself: to Specs once
its intent is approved, to Build once its spec is. A stage with no room leaves it where it is, approved, and it moves
once there is (`StageQueue`). An agent approves only as an automatic stage's reviewer (`FlowDraftReviews`)."""

from __future__ import annotations

from django.db import transaction

from apps.sprints.flow.lifecycle.actions.flow_agent_runs import FlowAgentRuns
from apps.sprints.flow.lifecycle.live.flow_lifecycle_live import FlowLifecycleLive
from apps.sprints.flow.services.drafts.flow_draft_access import FlowDraftAccess
from apps.sprints.flow.services.drafts.flow_draft_reviews import FlowDraftReviews
from apps.sprints.flow.services.flow_settings_service import FlowSettingsService
from apps.sprints.flow.services.no_room import NoRoom
from apps.sprints.models import Task
from apps.sprints.services.actor import ActorContext
from apps.sprints.services.exceptions import TaskMutationError


class FlowDraftApproval:
    def approve(self, *, actor: ActorContext, task: Task, part: str) -> Task:
        with transaction.atomic():
            draft = FlowDraftAccess.open(actor, task, part, doing='approved')
            FlowDraftReviews.require_reviewing(actor, task, part)
            if not draft.text(task).strip():
                raise TaskMutationError(f'Write the {draft.label} before approving it.')
            if not draft.is_approved(task):
                draft.approve(task, actor.user)
                FlowLifecycleLive().drafted(task, part)
            transaction.on_commit(lambda: FlowAgentRuns().ticket_changed(task))
        settings = FlowSettingsService.of(task.sprint.project)
        if draft.moves_on(settings):
            try:
                draft.move_on(actor, task)
            except NoRoom:
                pass  # It waits in the stage's queue.
        task.refresh_from_db()
        return task
