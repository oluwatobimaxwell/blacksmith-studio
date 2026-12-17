from __future__ import annotations

from dataclasses import dataclass

from apps.projects.models import Project
from apps.sprints.models import Task
from apps.sprints.services import ActorContext, TaskService
from clients.github import (
    CreatedBranch,
    GithubBranchExistsError,
    GithubBranchInfo,
    GithubClient,
)
from utils.refusal import Refusal

__all__ = [
    'TaskBranchService',
    'ProjectBranchService',
    'GithubNotConfigured',
    'CreateBranchResult',
]


class GithubNotConfigured(Refusal):
    pass


@dataclass(frozen=True, slots=True)
class CreateBranchResult:
    task: Task
    was_existing: bool
    source_branch: str


def _ensure_github_configured(project: Project) -> tuple[str, int]:
    repo_full_name = project.repo_full_name
    installation_id = project.github_installation_id
    if not repo_full_name or not installation_id:
        raise GithubNotConfigured(
            "This project isn't connected to GitHub yet — connect "
            'it on the project setup page first.',
        )
    return repo_full_name, installation_id


class TaskBranchService:
    def __init__(
        self,
        *,
        github_client_factory=GithubClient.for_installation,
        task_service: TaskService | None = None,
    ) -> None:
        self._github_client_factory = github_client_factory
        self._task_service = task_service or TaskService()

    def create_or_link_branch(
        self,
        *,
        actor: ActorContext,
        task: Task,
        branch_name: str,
        from_branch: str | None = None,
    ) -> CreateBranchResult:
        TaskService.require_open(task)
        project = task.sprint.project
        repo_full_name, installation_id = _ensure_github_configured(project)

        client = self._github_client_factory(installation_id)
        was_existing = False
        source_branch = ''
        try:
            created: CreatedBranch = client.create_branch_from(
                repo_full_name, branch_name, from_branch=from_branch,
            )
            source_branch = created.source_branch
        except GithubBranchExistsError:
            was_existing = True
            source_branch = from_branch or ''

        updated = self._task_service.update_task(
            actor=actor,
            task=task,
            github_branch=branch_name,
        )
        return CreateBranchResult(
            task=updated,
            was_existing=was_existing,
            source_branch=source_branch,
        )


class ProjectBranchService:
    def __init__(
        self,
        *,
        github_client_factory=GithubClient.for_installation,
    ) -> None:
        self._github_client_factory = github_client_factory

    def list_branches(self, project: Project) -> list[GithubBranchInfo]:
        repo_full_name, installation_id = _ensure_github_configured(project)
        client = self._github_client_factory(installation_id)
        return client.list_branches(repo_full_name)
