"""`PrReviewNoChangesNotification` — the apprentice asked for another
review of a branch that had not moved, so there was nothing to read.

This is the quietest failure in the review loop. They press "Request
new review", the button reports success, the worker finds the head
commit is the one it already reviewed, logs
`no_changes_since_last_review` and returns. Every signal they can see
says a review is coming. None is.

Carries Lars's own reply rather than a system phrasing of it — the
same words posted to the task thread, so the email and the thread say
one thing in one voice.

Context shape (from `ReviewNotifier.notify_no_changes`):

    {
        'task_id':    '<uuid>',
        'project_id': '<uuid>',
        'sprint_id':  '<uuid>',
        'pr_number':  4,
        'pr_url':     'https://github.com/o/r/pull/4',
        'commit_sha': '3ca293d…',
        'note':       "<Lars's reply>",
    }

Subject id is `<task_id>:<commit_sha>:no-changes` — one per commit, so
pressing the button four times on an unmoved branch mails them once.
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


@register_handler
class PrReviewNoChangesNotification(BaseNotification):
    event = NotificationEvent.PR_REVIEW_NO_CHANGES
    category = NotificationCategory.REVIEWS_GROWTH

    @classmethod
    def prerender(cls, *, user, context: dict[str, Any]) -> dict[str, str]:
        task = fetch_task(context.get('task_id'))
        return {
            'title': cls._headline(task),
            'body': cls._preview(context),
            'action_url': cls._action_url(context, task),
        }

    def render(self) -> NotificationPayload:
        task = fetch_task(self.context.get('task_id'))
        project = task.sprint.project if task else None
        headline = self._headline(task)
        url = self._action_url(self.context, task)

        ctx = {
            'user': self.user,
            'first_name': (self.user.first_name or '').strip() or 'there',
            'task_title': task.title if task else 'your task',
            'task_code': task.code if task else '',
            'project_name': project.name if project else '',
            'pr_number': self.context.get('pr_number') or '',
            'pr_url': self.context.get('pr_url') or '',
            # Lars's words, verbatim and identical to the task thread.
            'note': (self.context.get('note') or '').strip(),
            'headline': headline,
            **reviewer_context(),
            'summary_rows': self._summary_rows(task, self.context),
            'cta_url': url,
            'cta_label': 'Open the task',
        }
        html = render_to_string(
            'notifications/email/pr_review_no_changes.html', ctx,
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
    def _headline(task) -> str:
        """Says what happened, not that something happened.

        "Lars did not review X" is the fact the reader needs from the
        subject line, because the whole failure is believing a review
        is on its way.
        """
        reviewer = duty_holder_name(TeamDuty.REVIEW_PULL_REQUESTS)
        subject = task.code if task and task.code else 'your PR'
        return f'{reviewer} did not re-review {subject}: nothing had changed'

    @staticmethod
    def _summary_rows(task, context: dict[str, Any]) -> list[dict[str, Any]]:
        rows: list[dict[str, Any]] = []
        if task and task.code:
            rows.append({'label': 'Task', 'value': task.code, 'mono': True})
        sha = str(context.get('commit_sha') or '')
        if sha:
            rows.append({'label': 'Commit', 'value': sha[:7], 'mono': True})
        rows.append({'label': 'Outcome', 'value': 'Not reviewed'})
        return rows

    @staticmethod
    def _preview(context: dict[str, Any]) -> str:
        note = (context.get('note') or '').strip()
        if note:
            return snippet(note)
        return 'Push the changes that address the notes, then ask again.'

    @staticmethod
    def _action_url(context: dict[str, Any], task) -> str:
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
            return str(context.get('pr_url') or '')
        project = task.sprint.project if task else None
        return ProjectUrls.for_context(context, project).task(
            sprint_id, task_id,
        )
