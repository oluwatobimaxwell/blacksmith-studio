"""`PrReviewCompletedNotification` — fires when Lars finishes
reviewing the PR attached to one of the apprentice's tasks.

The review already lands in three places the apprentice has to go
looking for: the GitHub PR, the task thread, and the board chip.
None of them reach out. `TASK_COMMENT_POSTED` doesn't cover it either
— that handler deliberately skips agent-authored comments, and the
task-thread mirror of a review is authored by Lars.

Context shape (from `ReviewNotifier`):

    {
        'task_id':    '<uuid>',
        'project_id': '<uuid>',
        'sprint_id':  '<uuid>',
        'pr_number':  41,
        'pr_url':     'https://github.com/o/r/pull/41',
        'verdict':    'changes_requested' | 'approved',
        'findings_total': 3,
        'summary':    "<Lars's top-level summary>",
    }

Subject id is `<task_id>:<commit_sha>` — one notification per review
round. A re-review after a push is a new commit and so a new
notification; a duplicate dispatch for the same round is swallowed by
the dispatcher's unique constraint on `(user, event, subject_id)`.

Read state is keyed per task: writing a new round marks that reader's
older unread rounds for the same task as read (`on_written`), so the
bell shows one review per task rather than one per push.
"""

from __future__ import annotations

from typing import Any

from django.template.loader import render_to_string

from apps.ai.team_duties import TeamDuty
from apps.ai.utils.agent_identity import duty_holder_name

from apps.notifications.enums import NotificationCategory, NotificationEvent
from apps.notifications.utils.project_urls import ProjectUrls
from apps.notifications.utils.payloads import NotificationPayload
from apps.notifications.handlers.base import BaseNotification
from apps.notifications.handlers.registry import register_handler
from apps.notifications.utils.snippet import snippet
from apps.notifications.handlers.tasks.helpers import fetch_task, reviewer_context

#: Verdicts that mean "you have something to do". Anything else is a
#: pass, and the copy shifts accordingly.
_BLOCKING = 'changes_requested'


@register_handler
class PrReviewCompletedNotification(BaseNotification):
    event = NotificationEvent.PR_REVIEW_COMPLETED
    category = NotificationCategory.REVIEWS_GROWTH

    @classmethod
    def on_written(cls, receipt) -> None:
        from apps.notifications.services.superseded_reviews import SupersededReviews

        SupersededReviews().retire_older_than(receipt)

    @classmethod
    def prerender(cls, *, user, context: dict[str, Any]) -> dict[str, str]:
        task = fetch_task(context.get('task_id'))
        return {
            'title': cls._headline(context, task),
            'body': cls._preview(context),
            'action_url': cls._action_url(context, task),
        }

    def render(self) -> NotificationPayload:
        task = fetch_task(self.context.get('task_id'))
        project = task.sprint.project if task else None
        blocking = self._is_blocking(self.context)
        headline = self._headline(self.context, task)
        url = self._action_url(self.context, task)

        ctx = {
            'user': self.user,
            'first_name': (self.user.first_name or '').strip() or 'there',
            'task_title': task.title if task else 'your task',
            'task_code': task.code if task else '',
            'project_name': project.name if project else '',
            'pr_number': self.context.get('pr_number') or '',
            'pr_url': self.context.get('pr_url') or '',
            # Lars's own words, verbatim. The whole point of the email
            # is that it carries the review rather than being a
            # doorbell for it.
            'summary': (self.context.get('summary') or '').strip(),
            'findings_total': self.context.get('findings_total') or 0,
            'blocking': blocking,
            'headline': headline,
            **reviewer_context(),
            'summary_rows': self._summary_rows(task, blocking),
            'cta_url': url,
            'cta_label': (
                'Read the review' if blocking else 'Open the task'
            ),
        }
        html = render_to_string(
            'notifications/email/pr_review_completed.html', ctx,
        )
        return NotificationPayload(
            email_subject=headline,
            email_html=html,
            in_app_title=self.receipt.title,
            in_app_body=self.receipt.body,
            action_url=url,
        )

    # ── internals ─────────────────────────────────────────────────

    @staticmethod
    def _is_blocking(context: dict[str, Any]) -> bool:
        return (context.get('verdict') or '') == _BLOCKING

    @classmethod
    def _headline(cls, context: dict[str, Any], task) -> str:
        """Lead with the verdict, not with "Lars reviewed your PR".

        The apprentice's next action differs completely between the
        two, and the notification list is often read at a glance
        without opening anything.
        """
        reviewer = duty_holder_name(TeamDuty.REVIEW_PULL_REQUESTS)
        subject = task.code if task and task.code else 'your PR'
        if cls._is_blocking(context):
            count = context.get('findings_total') or 0
            if count:
                noun = 'change' if count == 1 else 'changes'
                return f'{reviewer} asked for {count} {noun} on {subject}'
            return f'{reviewer} asked for changes on {subject}'
        return f'{reviewer} approved {subject}'

    @staticmethod
    def _summary_rows(task, blocking: bool) -> list[dict[str, Any]]:
        """The receipt strip under the quote: what was reviewed and
        where it now stands. Rows are dropped rather than shown empty,
        so a task with no code or no sprint name doesn't render a
        column of blanks."""
        rows: list[dict[str, Any]] = []
        if task and task.code:
            rows.append({'label': 'Task', 'value': task.code, 'mono': True})
        if task and task.sprint_id:
            name = getattr(task.sprint, 'name', '')
            if name:
                rows.append({'label': 'Sprint', 'value': name})
        rows.append({
            'label': 'Outcome',
            'value': 'Changes requested' if blocking else 'No blockers',
        })
        return rows

    @staticmethod
    def _preview(context: dict[str, Any]) -> str:
        summary = (context.get('summary') or '').strip()
        if summary:
            return snippet(summary)
        return (
            'Open the task to read the review.'
            if (context.get('verdict') or '') == _BLOCKING
            else 'Nothing blocking. You can move this to Done.'
        )

    @staticmethod
    def _action_url(context: dict[str, Any], task) -> str:
        # Ids come off the context (captured when the review posted)
        # so the link survives the task being moved afterwards.
        project_id = str(context.get('project_id') or '') or (
            str(task.sprint.project_id) if task else ''
        )
        sprint_id = str(context.get('sprint_id') or '') or (
            str(task.sprint_id) if task else ''
        )
        task_id = str(context.get('task_id') or '') or (
            str(task.pk) if task else ''
        )
        if not (project_id and sprint_id and task_id):
            # No task route to send them to; the PR is still a real
            # destination and better than a dead button.
            return str(context.get('pr_url') or '')
        project = task.sprint.project if task else None
        return ProjectUrls.for_context(context, project).task(
            sprint_id, task_id,
        )
