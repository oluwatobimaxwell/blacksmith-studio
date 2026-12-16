"""`TaskAssignedNotification` — fires when an owner / EM / admin
hands a task to a human member.

Trigger lives on `TaskService`, at two moments: an explicit
assignment (`assign_task`, `add_task`), and the first time a drafted
task crosses onto the board (`_notify_promoted_from_draft`, reached
from enrichment, an explicit status change, or a restore). The second
exists because `bulk_create_drafts` writes the assignee straight onto
the row, so a task the planner hands to a teammate would otherwise
become real work having never told them.

Not a signal, and not because of double-fires — the receipt's
`(user, event_kind, subject_id)` uniqueness makes those harmless. A
signal cannot see the `ActorContext`, and both the `assigned_by` label
and the self-assign guard depend on it.

Context shape (from `TaskService._notify_task_assigned`):

    {
        'task_id':      '<uuid>',   # the assigned Task
        'sprint_id':    '<uuid>',   # parent sprint
        'project_id':   '<uuid>',
        'assigned_by':  'Bola',     # human-readable actor label
    }

Category: SPRINTS — task work is sprint-scoped. Muteable alongside
sprint lifecycle emails so a user who has muted sprints doesn't
suddenly get pinged per-task.

Subject id: `NotificationService` resolves it to `task_id`. Combined
with the dispatcher's `(user, event, subject_id)` unique constraint
that gives at-most-one email per (recipient, task) forever — a
reassign back to the same person doesn't spam, but an assign to a
brand-new task always fires.
"""

from __future__ import annotations

from typing import Any

from django.template.loader import render_to_string

from apps.notifications.enums import NotificationCategory, NotificationEvent
from apps.notifications.utils.project_urls import ProjectUrls
from apps.notifications.utils.payloads import NotificationPayload
from apps.notifications.handlers.base import BaseNotification
from apps.notifications.handlers.registry import register_handler
from apps.notifications.handlers.tasks.helpers import fetch_task


@register_handler
class TaskAssignedNotification(BaseNotification):
    event = NotificationEvent.TASK_ASSIGNED
    category = NotificationCategory.SPRINTS

    @classmethod
    def prerender(cls, *, user, context: dict[str, Any]) -> dict[str, str]:
        task = fetch_task(context.get('task_id'))
        assigned_by = _actor_label(context)
        task_title = task.title if task else 'a task'
        return {
            'title': f'{assigned_by} assigned you {task_title}',
            'body': (
                'Open the task to read the description and start when '
                'you are ready.'
            ),
            'action_url': cls._action_url(context, task),
        }

    def render(self) -> NotificationPayload:
        task = fetch_task(self.context.get('task_id'))
        assigned_by = _actor_label(self.context)
        task_title = task.title if task else 'a task'
        task_code = task.code if task else ''
        project = task.sprint.project if task else None
        project_name = project.name if project else ''
        url = self._action_url(self.context, task)
        headline = f'{assigned_by} assigned you {task_title}'

        ctx = {
            'user': self.user,
            'first_name': (self.user.first_name or '').strip() or 'there',
            'assigned_by': assigned_by,
            'task_title': task_title,
            'task_code': task_code,
            'project_name': project_name,
            'headline': headline,
            'cta_url': url,
            'cta_label': 'Open the task',
        }
        html = render_to_string(
            'notifications/email/task_assigned.html', ctx,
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
        project = None
        if task is not None:
            try:
                project = task.sprint.project
            except Exception:
                project = None
        return ProjectUrls.for_context(context, project).task(
            sprint_id, task_id,
        )


def _actor_label(context: dict[str, Any]) -> str:
    """Best-effort human name for whoever did the assigning — the
    service layer stamps it into `assigned_by` at dispatch time.
    Falls back to a neutral phrase so the email still reads well when
    the actor's name isn't resolvable."""
    label = (context.get('assigned_by') or '').strip()
    return label or 'Your team'
