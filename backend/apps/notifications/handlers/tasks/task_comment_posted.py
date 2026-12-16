"""`TaskCommentPostedNotification` — fires when another human writes
a comment on one of the apprentice's tasks. Agents talk to the user
directly through chat; this handler is for teammate-to-teammate
notifications only.

Context shape (from `notifications/signals.py:_notify_on_comment`):

    {
        'comment_id': '<uuid>',  # the Comment row
        'task_id':    '<uuid>',  # the parent Task
        'project_id': '<uuid>',
        'sprint_id':  '<uuid>',
        'author':     'Bola',    # human-readable name
        'snippet':    'first 240 chars of body',
    }

Subject id is `<task_id>:<author>:<yyyymmdd>` so a long back-and-forth
thread doesn't flood the inbox — the dispatcher's unique constraint
on `(user, event, subject_id)` debounces follow-up comments naturally.
"""

from __future__ import annotations

from typing import Any

from django.template.loader import render_to_string

from apps.notifications.enums import NotificationCategory, NotificationEvent
from apps.notifications.utils.project_urls import ProjectUrls
from apps.notifications.utils.payloads import NotificationPayload
from apps.notifications.handlers.base import BaseNotification
from apps.notifications.handlers.registry import register_handler
from apps.notifications.utils.snippet import snippet
from apps.notifications.handlers.tasks.helpers import author_label, fetch_comment, fetch_task


@register_handler
class TaskCommentPostedNotification(BaseNotification):
    event = NotificationEvent.TASK_COMMENT_POSTED
    category = NotificationCategory.REVIEWS_GROWTH

    @classmethod
    def prerender(cls, *, user, context: dict[str, Any]) -> dict[str, str]:
        comment = fetch_comment(context.get('comment_id'))
        task = fetch_task(context.get('task_id'))
        author = context.get('author') or (
            author_label(comment) if comment else 'A teammate'
        )
        task_title = task.title if task else 'your task'
        body_preview = (
            context.get('snippet')
            or (snippet(comment.body) if comment else '')
        )
        return {
            'title': f'{author} commented on {task_title}',
            'body': body_preview or 'Drop in to read the note.',
            'action_url': cls._action_url(context, task),
        }

    def render(self) -> NotificationPayload:
        comment = fetch_comment(self.context.get('comment_id'))
        task = fetch_task(self.context.get('task_id'))
        author = self.context.get('author') or (
            author_label(comment) if comment else 'A teammate'
        )
        task_title = task.title if task else 'your task'
        project = task.sprint.project if task else None
        project_name = project.name if project else ''
        body_text = (
            self.context.get('snippet')
            or (snippet(comment.body) if comment else '')
        )
        url = self._action_url(self.context, task)
        headline = f'{author} commented on {task_title}'

        ctx = {
            'user': self.user,
            'first_name': (self.user.first_name or '').strip() or 'there',
            'author': author,
            'task_title': task_title,
            'task_code': task.code if task else '',
            'project_name': project_name,
            'snippet': body_text,
            'headline': headline,
            'cta_url': url,
            'cta_label': 'Open the task',
        }
        html = render_to_string(
            'notifications/email/task_comment_posted.html', ctx,
        )
        return NotificationPayload(
            email_subject=headline,
            email_html=html,
            in_app_title=self.receipt.title,
            in_app_body=self.receipt.body,
            action_url=url,
        )

    @staticmethod
    def _action_url(context: dict[str, Any], task) -> str:
        # Ids on the context were captured at signal time and don't
        # drift if the task is later moved. Fall back to the live row
        # only when the context is missing them.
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
            return ''
        project = task.sprint.project if task else None
        return ProjectUrls.for_context(context, project).task(
            sprint_id, task_id,
        )
