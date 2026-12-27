"""`AskMergeApproval` — the ticket reached Deploy with its review, CI and test cases passed: its owner is told, in the
app and by email, to look it over and merge it. Once per pull request head."""

from __future__ import annotations

from apps.sprints.flow.lifecycle.actions.action_refused import ActionRefused
from apps.sprints.flow.lifecycle.actions.action_result import ActionResult
from apps.sprints.flow.lifecycle.actions.base_action import BaseAction
from apps.sprints.flow.lifecycle.moves.flow_step import FlowStep
from apps.sprints.flow.lifecycle.work.flow_notices import FlowNotices
from apps.sprints.models.enums.flow_action_kind import FlowActionKind


class AskMergeApproval(BaseAction):
    kind = FlowActionKind.EMAIL
    summary = 'Ask the owner to approve and merge.'
    built = True
    #: On an automatic Deploy the releaser merges it (`ReleaseTicket`), and the owner is not asked.
    on_automatic = False

    def run(self, step: FlowStep) -> ActionResult:
        from apps.notifications.enums import NotificationEvent

        pr = step.task.linked_pull_request()
        head = pr.head_sha if pr is not None else ''
        if not FlowNotices().tell_owner(step.task, NotificationEvent.FLOW_READY_TO_MERGE, occasion=f'merge:{head}'):
            raise ActionRefused('The ticket has no owner to approve the merge.')
        return ActionResult()
