"""The statuses apps know: the sprint ones, so an app made before Flow never meets a status it does not know. A Flow
ticket reads as the sprint status nearest its stage: before Build as To do, in Build as In progress, and in Review,
Test or Deploy as In review. `AppTicketStatus` reads, lists and sets them."""

from __future__ import annotations

from apps.sprints.models import TaskStatus

AS_SPRINT_STATUS: dict[str, str] = {
    TaskStatus.BACKLOG: TaskStatus.TODO,
    TaskStatus.PLAN: TaskStatus.TODO,
    TaskStatus.SPECS: TaskStatus.TODO,
    TaskStatus.MAINTAIN: TaskStatus.TODO,
    TaskStatus.BUILD: TaskStatus.IN_PROGRESS,
    TaskStatus.REVIEW: TaskStatus.IN_REVIEW,
    TaskStatus.TEST: TaskStatus.IN_REVIEW,
    TaskStatus.DEPLOY: TaskStatus.IN_REVIEW,
}

APP_STATUS_CHOICES: list[tuple[str, str]] = [
    (value, label) for value, label in TaskStatus.choices if value not in AS_SPRINT_STATUS
]
