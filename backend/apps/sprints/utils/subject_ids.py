"""What a run or a message is about, as its live events say it: a ticket or a project session, and the project."""

from __future__ import annotations

from typing import Any

__all__ = [
    'apps_of', 'branch_of', 'chat_ids_of', 'ids_of', 'is_open', 'live_ids', 'live_of', 'owner_id_of', 'owner_of', 'project_id_of', 'project_of', 'runs_of',
    'subject_by_id', 'subject_of',
]


def ids_of(item: Any) -> dict[str, Any]:
    """`{'task_id': …}` for a ticket's run or message, `{'session_id': …}` for a project session's: the filter for the
    same chat's runs and messages."""
    return {'task_id': item.task_id} if item.task_id else {'session_id': item.session_id}


def chat_ids_of(item: Any) -> dict[str, Any]:
    """`ids_of`, narrowed to the item's own chat on a ticket that has had more than one: what was said in it, and
    nothing of a chat before or after it."""
    return {**ids_of(item), **({'chat_id': item.chat_id} if item.chat_id else {})}


def live_ids(item: Any) -> dict[str, Any]:
    """`ids_of`, as a live event or a worker's task carries it: the id as text, as the page compares it."""
    return {field: str(value) for field, value in ids_of(item).items()}


def runs_of(subject: Any) -> dict[str, Any]:
    """The filter for a ticket's or a project session's own records (runs, messages, pushes, test cases, design notes
    and reviews), and what a new one is made with: `{'task': …}` or `{'session': …}`."""
    from apps.sprints.models import Task

    return {'task': subject} if isinstance(subject, Task) else {'session': subject}


def project_of(subject: Any) -> Any:
    """A ticket's project, or a project session's."""
    from apps.sprints.models import Task

    return subject.sprint.project if isinstance(subject, Task) else subject.project


def branch_of(subject: Any) -> str:
    """The branch a ticket's or a project session's work is pushed to; '' before it has one."""
    from apps.sprints.models import Task

    return subject.github_branch if isinstance(subject, Task) else subject.branch


def apps_of(subject: Any) -> list[Any]:
    """The Studio apps a chat works on, each in a folder of its own beside the repository. A ticket works on none."""
    from apps.sprints.models import Task

    return [] if isinstance(subject, Task) else list(subject.apps.all())


def project_id_of(item: Any) -> Any:
    """The project of a ticket's or a project session's run or message."""
    return item.task.sprint.project_id if item.task_id else item.session.project_id


def subject_of(item: Any) -> Any:
    """The ticket or the project session a run, a push or a test case belongs to."""
    return item.task if item.task_id else item.session


def live_of(subject: Any) -> dict[str, str]:
    """A ticket's or a project session's id as its live events carry it: `{'task_id': …}` or `{'session_id': …}`."""
    from apps.sprints.models import Task

    return {'task_id': str(subject.pk)} if isinstance(subject, Task) else {'session_id': str(subject.pk)}


def owner_id_of(subject: Any) -> Any:
    """Who the work is for: a ticket's owner, or the person in the project session."""
    from apps.sprints.models import Task

    return subject.assignee_user_id if isinstance(subject, Task) else subject.user_id


def is_open(subject: Any) -> bool:
    """Whether its work may still change: a ticket not closed, a project session not deleted."""
    from apps.sprints.models import CLOSED_STATUSES, Task

    return subject.status not in CLOSED_STATUSES if isinstance(subject, Task) else subject.deleted_at is None


def owner_of(subject: Any) -> Any:
    """`owner_id_of`'s person: a ticket's owner, or None for a ticket with none; the person in a project session."""
    from apps.sprints.models import Task

    return subject.assignee_user if isinstance(subject, Task) else subject.user


def subject_by_id(*, task_id: Any = '', session_id: Any = '') -> Any:
    """The ticket or the project session a worker was asked about, by whichever id it was given; None when it is
    gone."""
    from apps.sprints.models import ProjectSession, Task

    if task_id:
        return Task.objects.select_related('sprint__project', 'assignee_user').filter(pk=task_id).first()
    if session_id:
        return ProjectSession.objects.select_related('project', 'user').filter(pk=session_id).first()
    return None
