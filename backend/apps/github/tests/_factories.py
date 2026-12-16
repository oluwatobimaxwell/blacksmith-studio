from __future__ import annotations

from datetime import timedelta

from django.utils import timezone

from apps.projects.models import (
    Archetype,
    Project,
    ProjectMode,
    SetupPath,
    Specialization,
)
from apps.sprints.models import Sprint, Task
from apps.users.models import CustomUser


def make_user(email: str = 'owner@example.com') -> CustomUser:
    return CustomUser.objects.create_user(
        email=email, password='x', first_name='O',
    )


def make_project(
    user: CustomUser | None = None,
    *,
    name: str = 'Atlas',
    repo_full_name: str = '',
    github_installation_id: int | None = None,
    mode: str = ProjectMode.APPRENTICESHIP,
) -> Project:
    return Project.objects.create(
        user=user or make_user(),
        name=name,
        archetype=Archetype.STARTUP_SENIOR,
        specialization=Specialization.FULLSTACK,
        setup_path=SetupPath.NEW,
        repo_full_name=repo_full_name,
        github_installation_id=github_installation_id,
        mode=mode,
    )


def make_sprint(project: Project, *, code: str = 'TXN', number: int = 1) -> Sprint:
    today = timezone.now().date()
    return Sprint.objects.create(
        project=project,
        name=f'{code} sprint',
        code=code,
        number=number,
        start_date=today,
        end_date=today + timedelta(days=14),
    )


def make_task(sprint: Sprint, *, code: str = 'TXN-001', title: str = 'Add button') -> Task:
    return Task.objects.create(sprint=sprint, code=code, title=title)
