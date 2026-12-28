"""What sprints takes uploads for: evidence of a failed test case, and files sent to a ticket's teammate."""

from __future__ import annotations

from typing import Any

from django.core.exceptions import ValidationError

from apps.uploads.enums import UploadPurpose
from apps.uploads.exceptions import UploadRefused
from apps.uploads.owners import owners

from apps.sprints.models import CLOSED_STATUSES, ProjectSession, QaCase, Task
from apps.sprints.services.tasks.task_ownership import TaskOwnership

__all__ = ['register']


def _qa_case_project(user: Any, owner_id: str) -> str:
    """Only the ticket's owner marks its cases, and only while it is open. A project session's cases are its
    person's, while it is kept."""
    try:
        case = QaCase.objects.select_related('task', 'task__sprint', 'session').filter(pk=owner_id).first()
    except (ValueError, ValidationError):
        case = None
    if case is not None and case.session is not None:
        if case.session.user_id != user.pk or case.session.deleted_at is not None:
            raise UploadRefused('Evidence can only be attached to a test case in your own chat.')
        return str(case.session.project_id)
    if case is None or case.task.assignee_user_id != user.pk:
        raise UploadRefused('Evidence can only be attached to a test case on a ticket you own.')
    if case.task.status in CLOSED_STATUSES:
        raise UploadRefused('This ticket is closed.')
    return str(case.task.sprint.project_id)


def _task_chat_project(user: Any, owner_id: str) -> str:
    """Whoever may decide for the ticket: chat with its teammate, review its design. While it is open. Or the
    person whose own project session it is."""
    try:
        task = Task.objects.select_related('sprint').filter(pk=owner_id).first()
        session = None if task else ProjectSession.objects.filter(pk=owner_id, user=user, deleted_at__isnull=True).first()
    except (ValueError, ValidationError):
        task = session = None
    if session is not None:
        return str(session.project_id)
    if task is None or not TaskOwnership.may_decide(user, task):
        raise UploadRefused(TaskOwnership.REFUSAL)
    if task.status in CLOSED_STATUSES:
        raise UploadRefused('This ticket is closed.')
    return str(task.sprint.project_id)


def register() -> None:
    owners.register(UploadPurpose.QA_EVIDENCE, _qa_case_project)
    owners.register(UploadPurpose.TASK_MESSAGE, _task_chat_project)
    # An agent's screenshot of the preview, for the ticket or the chat it works, before it is kept with a test case.
    owners.register(UploadPurpose.PREVIEW_SHOT, _task_chat_project)
    # A design review is decided by the same people, on an open ticket.
    owners.register(UploadPurpose.DESIGN_REVIEW, _task_chat_project)
