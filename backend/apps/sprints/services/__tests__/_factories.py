"""Shared seed helpers for the sprints service tests."""

from __future__ import annotations

from datetime import date

from apps.projects.models import (
    Archetype,
    Project,
    ProjectMode,
    SetupPath,
    Specialization,
)
from apps.users.models import CustomUser

from apps.sprints.models import Sprint, SprintStatus, Task, TaskStatus
from apps.sprints.services.actor import ActorContext


def seed_user(email: str = 'apprentice@example.com') -> CustomUser:
    user = CustomUser.objects.create_user(
        email=email, password='x', first_name='Apprentice',
    )
    # Signup lands users on Free (Lite-level: 1 project, 1 sprint).
    # Sprint-service tests routinely create multiple sprints per
    # project — upgrade to Plus so quota isn't the thing under test.
    from apps.billing.__tests__.factories import upgrade_subject_to_plan
    from apps.billing.services import BillingSubjectService
    upgrade_subject_to_plan(
        BillingSubjectService().for_user_subject(user), 'plus',
    )
    return user


def seed_project(user: CustomUser, name: str = 'Lendkit') -> Project:
    return Project.objects.create(
        user=user,
        name=name,
        archetype=Archetype.STARTUP_SENIOR,
        specialization=Specialization.FULLSTACK,
        setup_path=SetupPath.NEW,
    )


def actor_for(user: CustomUser, *, agent_slug: str = '') -> ActorContext:
    return ActorContext(user=user, agent_slug=agent_slug)


def seed_sprint(
    project: Project,
    *,
    number: int = 1,
    code: str = '',
    status: str = SprintStatus.PLANNED,
    name: str = 'Sprint',
    start: date = date(2026, 5, 1),
    end: date = date(2026, 5, 15),
) -> Sprint:
    return Sprint.objects.create(
        project=project,
        number=number,
        code=code or f'S{number:02d}',
        name=name,
        status=status,
        start_date=start,
        end_date=end,
    )


def seed_draft(
    sprint: Sprint,
    *,
    actor: ActorContext,
    title: str = 'Add login form',
    assignee_user_id=None,
):
    """One drafted task on `sprint`, created the way the planning agent
    creates them — through `bulk_create_drafts`, which writes the
    assignee straight onto the row."""
    from apps.sprints.services.tasks.task_service import TaskDraftSpec, TaskService

    return TaskService().bulk_create_drafts(
        actor=actor,
        sprint=sprint,
        specs=[TaskDraftSpec(
            title=title,
            short_description='-',
            assignee_user_id=assignee_user_id,
        )],
    )[0]


def seed_teammate_task(*, teammates: bool = True, repo: str = 'acme/atlas') -> tuple[CustomUser, Project, Task]:
    """A ticket a teammate can work: professional mode, teammates on, a
    repository, and Tunde on it."""
    user = seed_user()
    project = seed_project(user)
    project.mode = ProjectMode.PROFESSIONAL
    project.ai_teammates_enabled = teammates
    project.repo_full_name = repo
    project.save(update_fields=['mode', 'ai_teammates_enabled', 'repo_full_name'])
    sprint = seed_sprint(project, status=SprintStatus.ACTIVE)
    task = Task.objects.create(
        sprint=sprint, title='Add the reviews endpoint', code='ATL-7',
        status=TaskStatus.TODO, assignee_user=user,
        assignee_agent_slug='tunde',
    )
    return user, project, task
