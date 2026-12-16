"""`ActivityPayload` — one person's recent work on the project as the agent reads it."""

from __future__ import annotations

from typing import Any

from utils.display_name import display_name

__all__ = ['ActivityPayload']


class ActivityPayload:
    #: How many of each person's comments and messages come back, enough to say what was discussed.
    EXCERPTS = 5

    @classmethod
    def of(cls, activity) -> dict[str, Any]:
        return {
            'name': display_name(activity.user),
            'pull_requests_opened': [cls._pull_request(pr) for pr in activity.prs_opened],
            'pull_requests_merged': [cls._pull_request(pr) for pr in activity.prs_merged],
            'tickets_done': [f'{task.code} {task.title}' for task in activity.tasks_completed],
            'review_comments': activity.review_comments,
            'said_on_tickets': activity.task_comment_texts[:cls.EXCERPTS],
            'said_in_channels': activity.channel_message_texts[:cls.EXCERPTS],
            'in_flight': [
                {'ticket': f'{task.code} {task.title}', 'status': task.status, 'days_in_status': task.days_in_status, 'stuck': task.is_stalled}
                for task in activity.in_flight
            ],
        }

    @staticmethod
    def _pull_request(pr) -> str:
        return f'#{pr.number} {pr.task_title}'.strip()
