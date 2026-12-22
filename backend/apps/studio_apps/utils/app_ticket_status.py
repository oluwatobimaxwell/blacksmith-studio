"""A ticket's status as apps read and set it: the sprint statuses, so an app made before Flow never meets a status it
does not know. A Flow ticket reads as the sprint status nearest its stage: before Build as To do, in Build as In
progress, and in Test or Deploy as In review."""

from __future__ import annotations

from apps.sprints.models import TaskStatus

AS_SPRINT_STATUS: dict[str, str] = {
    TaskStatus.BACKLOG: TaskStatus.TODO,
    TaskStatus.PLAN: TaskStatus.TODO,
    TaskStatus.DESIGN: TaskStatus.TODO,
    TaskStatus.MAINTAIN: TaskStatus.TODO,
    TaskStatus.BUILD: TaskStatus.IN_PROGRESS,
    TaskStatus.TEST: TaskStatus.IN_REVIEW,
    TaskStatus.DEPLOY: TaskStatus.IN_REVIEW,
}

APP_STATUS_CHOICES: list[tuple[str, str]] = [
    (value, label) for value, label in TaskStatus.choices if value not in AS_SPRINT_STATUS
]


def app_ticket_status(status: str) -> str:
    return AS_SPRINT_STATUS.get(status, status)
