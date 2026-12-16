"""Shared test factories for the comments app.

Wraps the existing sprints factories (Users, Projects, Sprints, Tasks)
and adds a `make_comment` that writes into the new `Comment` model with
the task subject-type resolved via ContentType.
"""

from __future__ import annotations

from datetime import timedelta
from uuid import UUID

from django.contrib.contenttypes.models import ContentType
from django.utils import timezone

from apps.sprints.__tests__.factories import (
    make_project,
    make_sprint,
    make_task,
    make_user,
)
from apps.sprints.models import Task
from apps.users.models import CustomUser

from apps.comments.models import Comment


__all__ = [
    'make_project',
    'make_sprint',
    'make_task',
    'make_user',
    'make_task_comment',
]


def make_task_comment(
    task: Task,
    *,
    body: str = 'body',
    author: CustomUser | None = None,
    agent_slug: str = '',
    minutes_ago: int = 0,
) -> Comment:
    task_ct = ContentType.objects.get_for_model(Task)
    comment = Comment.objects.create(
        subject_type=task_ct,
        subject_id=task.id,
        body=body,
        author_user=author,
        author_agent_slug=agent_slug,
    )
    if minutes_ago:
        when = timezone.now() - timedelta(minutes=minutes_ago)
        Comment.objects.filter(id=comment.id).update(created_at=when)
        comment.refresh_from_db()
    return comment
