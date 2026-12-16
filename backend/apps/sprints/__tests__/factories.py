"""Shared test factories for the sprints app — used by every
`__tests__/` module that needs to seed users / projects / sprints /
tasks / comments without retyping boilerplate."""

from __future__ import annotations

from datetime import date, timedelta

from django.contrib.contenttypes.models import ContentType
from django.utils import timezone

from apps.comments.models import Comment
from apps.projects.models import (
    Archetype,
    Project,
    SetupPath,
    Specialization,
)
from apps.users.models import CustomUser

from apps.sprints.models import (
    Sprint,
    SprintMember,
    SprintMemberRole,
    SprintStatus,
    Task,
    TaskPriority,
    TaskStatus,
)


def make_user(
    email: str = 'tobi@example.com', *, first_name: str = 'Tobi',
) -> CustomUser:
    return CustomUser.objects.create_user(
        email=email, password='hunter22', first_name=first_name,
    )


def make_project(
    user: CustomUser,
    *,
    specialization: str = Specialization.FULLSTACK,
    level: int | None = None,
) -> Project:
    project = Project.objects.create(
        user=user,
        name='Atlas',
        archetype=Archetype.STARTUP_SENIOR,
        specialization=specialization,
        setup_path=SetupPath.NEW,
    )
    if level is not None:
        project.level = level
        project.save(update_fields=['level'])
    return project


def make_sprint(
    project: Project,
    *,
    agent_slugs: list[str] | None = None,
    name: str = 'Foundations',
    number: int = 1,
) -> Sprint:
    sprint = Sprint.objects.create(
        project=project, number=number, code='ATL' if number == 1 else f'ATL{number}', name=name,
        status=SprintStatus.ACTIVE,
        start_date=date(2026, 5, 1), end_date=date(2026, 5, 15),
    )
    for slug in (agent_slugs or []):
        SprintMember.objects.create(
            sprint=sprint, agent_slug=slug,
            role=SprintMemberRole.CONTRIBUTOR,
        )
    return sprint


def make_task(
    sprint: Sprint,
    *,
    title: str = 'Refactor the auth middleware',
    description: str = 'Reduce duplication in the session token check.',
    status: str = TaskStatus.IN_PROGRESS,
    priority: str = TaskPriority.HIGH,
    assignee_agent_slug: str = '',
    assignee_user: CustomUser | None = None,
) -> Task:
    return Task.objects.create(
        sprint=sprint,
        title=title,
        description=description,
        status=status,
        priority=priority,
        assignee_agent_slug=assignee_agent_slug,
        assignee_user=assignee_user,
    )


def make_comment(
    task: Task,
    *,
    body: str,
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


def write_chat_cases_for_ticket(session, sprint, user) -> 'Task':
    """A round of test cases written in a chat that works ticket LDG-7: one case for the ticket, one for the chat."""
    from services.developer.qa import TestCaseDraft

    from apps.sprints.models import SessionTicket, TaskRun, TaskRunState, TaskStatus
    from apps.sprints.services.checks.qa_checklist_service import QaChecklistService
    from apps.sprints.utils.enums import TaskRunKind

    worked = make_task(sprint, status=TaskStatus.IN_PROGRESS)
    worked.code = 'LDG-7'
    worked.save(update_fields=['code'])
    SessionTicket.objects.create(session=session, task=worked, added_by=user)
    run = TaskRun.objects.create(session=session, kind=TaskRunKind.TURN, agent_slug='ravi', state=TaskRunState.RUNNING)
    QaChecklistService().write_round(run, [
        TestCaseDraft(title='Logs out', steps='1. Click Log out.', expected='The sign-in page shows.', ticket='ldg-7'),
        TestCaseDraft(title='Header still fits', steps='1. Narrow the window.', expected='Nothing wraps.'),
    ])
    return worked
