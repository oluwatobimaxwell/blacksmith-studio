"""Fixtures for the standups app — seed a project, a completed task
event, and a merged PR inside a known UTC window."""

from __future__ import annotations

from datetime import datetime
from zoneinfo import ZoneInfo

from apps.github.models import PullRequest, PullRequestStatus
from apps.sprints.models import SprintEvent, SprintEventAction, TaskStatus

UTC = ZoneInfo('UTC')


def status_change_event(
    *, sprint, task, actor_user, to_status: str, when: datetime,
) -> SprintEvent:
    event = SprintEvent.objects.create(
        sprint=sprint,
        task=task,
        action=SprintEventAction.TASK_STATUS_CHANGED,
        actor_user=actor_user,
        payload={'to': to_status},
    )
    SprintEvent.objects.filter(id=event.id).update(created_at=when)
    return event


def complete_task_event(*, sprint, task, actor_user, when: datetime) -> SprintEvent:
    return status_change_event(
        sprint=sprint, task=task, actor_user=actor_user,
        to_status=TaskStatus.DONE, when=when,
    )


def merged_pr(*, project, task, number: int, opened: datetime, merged: datetime) -> PullRequest:
    return PullRequest.objects.create(
        project=project,
        task=task,
        pr_number=number,
        repo_full_name=project.repo_full_name or 'acme/atlas',
        head_branch=f'feat/pr-{number}',
        status=PullRequestStatus.MERGED,
        opened_at=opened,
        merged_at=merged,
    )


def task_comment(*, task, author, when: datetime):
    from django.contrib.contenttypes.models import ContentType

    from apps.comments.models import Comment
    from apps.sprints.models import Task

    task_ct = ContentType.objects.get_for_model(Task)
    comment = Comment.objects.create(
        subject_type=task_ct, subject_id=task.id,
        body='Some thoughts on the ticket.', author_user=author,
    )
    Comment.objects.filter(id=comment.id).update(created_at=when)
    return comment


def channel_message(
    *, project, sender, when: datetime,
    text: str = 'We should cache the report query in Redis.',
):
    from apps.ai.models import (
        Conversation,
        ConversationKind,
        Message,
        MessageRole,
    )

    convo = Conversation.objects.create(
        project=project, kind=ConversationKind.CHANNEL,
    )
    message = Message.objects.create(
        conversation=convo, role=MessageRole.USER,
        content_blocks=[{'type': 'text', 'text': text}], sender_user=sender,
    )
    Message.objects.filter(id=message.id).update(created_at=when)
    return message
