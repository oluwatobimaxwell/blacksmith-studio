"""`AskMergeApproval` — the ticket reached Deploy with its review, CI and test cases passed: its owner is told, in the
app and by email, to look it over and merge it. Read again under the ticket's lock first, as a worker may take it
late: a ticket that left Deploy, was handed to its owner, or whose review, CI or test cases no longer pass on its
latest commit is not asked about. Once per pull request head and entry into Deploy."""

from __future__ import annotations

from apps.sprints.flow.lifecycle.actions.action_refused import ActionRefused
from apps.sprints.flow.lifecycle.actions.action_result import ActionResult
from apps.sprints.flow.lifecycle.actions.base_action import BaseAction
from apps.sprints.flow.lifecycle.moves.flow_step import FlowStep
from apps.sprints.flow.lifecycle.work.flow_notices import FlowNotices
from apps.sprints.models import TaskStatus
from apps.sprints.models.enums.flow_action_kind import FlowActionKind


class AskMergeApproval(BaseAction):
    kind = FlowActionKind.EMAIL
    summary = 'Ask the owner to approve and merge.'
    built = True
    #: On an automatic Deploy the releaser merges it (`ReleaseTicket`), and the owner is not asked.
    on_automatic = False

    def run(self, step: FlowStep) -> ActionResult:
        from django.db import transaction

        from apps.notifications.enums import NotificationEvent
        from apps.sprints.flow.services.flow_entry import FlowEntry
        from apps.sprints.services.tasks.stage_routes.stage_routes import StageRoutes

        task, notices = step.task, FlowNotices()
        with transaction.atomic():
            FlowEntry.lock(task)
            if task.status != TaskStatus.DEPLOY:
                return ActionResult(message='The ticket left Deploy, so its owner was not asked to merge.')
            if task.blocked_at is not None:
                return ActionResult(message='The ticket was handed to its owner, who was not asked to merge as well.')
            if StageRoutes.of(task).check_stage(task) != TaskStatus.DEPLOY:
                return ActionResult(message='Its review, CI or test cases no longer pass, so its owner was not asked.')
            pr = task.linked_pull_request()
            occasion = f'merge:{pr.head_sha if pr is not None else ""}:{notices.entry(task)}'
            if not notices.tell_owner(task, NotificationEvent.FLOW_READY_TO_MERGE, occasion=occasion):
                raise ActionRefused('The ticket has no owner to approve the merge.')
        return ActionResult()
