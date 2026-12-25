"""`TaskPrService` — open + merge pull requests on GitHub for a
task, and fetch live state.

PR writes (open, merge) go through the apprentice's own OAuth token
so GitHub attributes the actions to them, not the App/bot. Credentials
are resolved through `CredentialRegistry` with `USER_ACTION` — OAuth
primary, App install as a *durability* slot the registry provides so
health signals stay consistent, but rejected here at the call site
because the App fallback would open the PR under the reviewer bot.

The installation token stays reserved for reads (`get_pr`) and for
services that legitimately act as the App (webhook processing, etc.).
"""

from __future__ import annotations

import re
from dataclasses import dataclass

from apps.projects.models import Project
from apps.sprints.models import Task
from apps.sprints.services import ActorContext, TaskService
from apps.sprints.utils.subject_ids import branch_of, project_of, runs_of
from apps.users.models import CustomUser
from clients.github import GithubClient, GithubPullRequest

from apps.github.credentials import (
    CredentialPurpose,
    CredentialRegistry,
    CredentialSource,
    NoCredentialAvailable,
)
from apps.github.services.pull_request_service import PullRequestService
from apps.github.services.task_branch_service import GithubNotConfigured

__all__ = [
    'TaskPrService',
    'CreatePrResult',
    'NoOAuthGrantError',
    'pr_number_from_url',
]


_PR_URL_NUMBER = re.compile(
    r'^https?://github\.com/[^/]+/[^/]+/pull/(\d+)(?:[/?#].*)?$',
)


def pr_number_from_url(url: str) -> int | None:
    """Public helper — parse the PR number out of a canonical GitHub
    pull-request URL. Returns `None` for anything that doesn't match
    the exact shape (empty string, non-PR URLs, malformed input).
    Exposed so `TaskService.update_task` can keep `github_pr_number`
    synced with `github_pr_url` when a caller links an existing PR by
    URL only — every downstream consumer (reviewer preflight, active-
    reviews webhook matcher, done gate) keys off the number, so a URL
    with no derived number reads as "no PR linked" and blocks
    progress."""
    match = _PR_URL_NUMBER.match(url.strip())
    return int(match.group(1)) if match else None


class NoOAuthGrantError(GithubNotConfigured):
    """The apprentice hasn't connected their GitHub account (or their
    grant was rejected + auto-cleared, or the registry could only offer
    an App-install fallback that would defeat attribution). PR writes
    need the user's OAuth token so GitHub attributes the action to
    them, not the App."""


def _ensure_github_configured(project: Project) -> tuple[str, int]:
    repo_full_name = project.repo_full_name
    installation_id = project.github_installation_id
    if not repo_full_name or not installation_id:
        raise GithubNotConfigured(
            "This project isn't connected to GitHub yet — connect "
            'it on the project setup page first.',
        )
    return repo_full_name, installation_id


@dataclass(frozen=True, slots=True)
class CreatePrResult:
    task: Task
    pull_request: GithubPullRequest


class TaskPrService:
    def __init__(
        self,
        *,
        credential_registry: CredentialRegistry | None = None,
        github_client_factory=GithubClient.for_installation,
        user_client_factory=GithubClient,
        task_service: TaskService | None = None,
    ) -> None:
        self._registry = credential_registry or CredentialRegistry()
        self._github_client_factory = github_client_factory
        self._user_client_factory = user_client_factory
        self._task_service = task_service or TaskService()

    def create_pr(
        self,
        *,
        actor: ActorContext,
        task: Task,
        title: str,
        body: str = '',
        base: str | None = None,
        draft: bool = False,
    ) -> CreatePrResult:
        """Open a PR from `task.github_branch` into `base` (or the
        repo's default branch when omitted). Uses the actor's OAuth
        token so GitHub attributes the PR to them. Persists the PR url
        + number on the task; the live state stays on GitHub."""
        TaskService.require_open(task)
        project = task.sprint.project
        repo_full_name, installation_id = _ensure_github_configured(project)
        if not task.github_branch:
            raise GithubNotConfigured(
                'Add a branch to the task before opening a PR.',
            )

        user_client = self._user_client_for(project=project, user=actor.user)
        # The installation token is still used to look up the repo's
        # default branch — that's a repo read, not attributed to
        # anyone, and reusing the App credential avoids requiring the
        # user's OAuth token to have list-branch scope on the repo.
        app_client = self._github_client_factory(installation_id)
        base_branch = (base or '').strip() or self._default_branch(app_client, repo_full_name)
        # One already open for the branch is this ticket's, opened by an
        # earlier attempt that failed after GitHub had it: linked, not opened
        # twice, which GitHub refuses.
        pull = app_client.find_open_pull_request(repo_full_name, head=task.github_branch) or user_client.create_pull_request(
            repo_full_name,
            head=task.github_branch,
            base=base_branch,
            title=title,
            body=body,
            draft=draft,
        )

        return CreatePrResult(task=self._link(actor, task, pull, repo_full_name), pull_request=pull)

    def link_ticket_pr(self, *, actor: ActorContext, task: Task, branch: str) -> GithubPullRequest | None:
        """A chat's ticket given a pull request of its own: the ticket on `branch`, and the pull request open for that
        branch linked to it alone. None when the branch has none open, and the ticket keeps the branch it had."""
        repo_full_name, installation_id = _ensure_github_configured(project_of(task))
        pull = self._github_client_factory(installation_id).find_open_pull_request(repo_full_name, head=branch)
        if pull is None:
            return None
        task = self._task_service.update_task(actor=actor, task=task, github_branch=branch)
        self._link(actor, task, pull, repo_full_name)
        return pull

    def link_open_pr(self, *, actor: ActorContext, task) -> GithubPullRequest | None:
        """The pull request open for a ticket's or a project session's branch, linked to it: one opened outside
        Blacksmith, as the teammate does with `gh`. None when the branch has none open."""
        repo_full_name, installation_id = _ensure_github_configured(project_of(task))
        if not branch_of(task):
            return None
        pull = self._github_client_factory(installation_id).find_open_pull_request(
            repo_full_name, head=branch_of(task),
        )
        if pull is not None:
            self._link(actor, task, pull, repo_full_name)
        return pull

    def _link(self, actor: ActorContext, task, pull: GithubPullRequest, repo_full_name: str):
        """The pull request on the ticket or the project session, and on each ticket the session works, and it on the
        pull request: linked where it is known, rather than left for a webhook or a review to guess from the branch."""
        if isinstance(task, Task):
            updated = self._task_service.update_task(
                actor=actor, task=task, github_pr_url=pull.url, github_pr_number=pull.number,
            )
        else:
            from apps.sprints.services.chats.session_tickets import SessionTickets

            task.github_pr_url, task.github_pr_number = pull.url, pull.number
            task.save(update_fields=['github_pr_url', 'github_pr_number', 'updated_at'])
            SessionTickets().link_pull_request(session=task, actor=actor)
            updated = task
        PullRequestService.get_or_create(
            project=project_of(task), pr_number=pull.number, repo_full_name=repo_full_name,
            head_branch=branch_of(task), **runs_of(updated),
        )
        return updated

    def merge_pr(
        self,
        *,
        actor: ActorContext,
        task,
        merge_method: str = 'merge',
        number: int | None = None,
        sha: str = '',
    ) -> None:
        """Merge the task's linked PR into its base branch using the
        actor's OAuth token. Raises `NoOAuthGrantError` when the user
        has no live OAuth grant, `GithubNotConfigured` when the task
        has no linked PR, and re-raises `GithubValidationError` /
        `GithubForbiddenError` verbatim so the caller can surface the
        GitHub-provided message (conflict, branch protection, etc.).
        `number` and `sha`, when the caller read the pull request: merge
        that one, and only while `sha` is its head."""
        project = project_of(task)
        repo_full_name, _ = _ensure_github_configured(project)
        number = number or task.github_pr_number or pr_number_from_url(
            task.github_pr_url or '',
        )
        if not number:
            raise GithubNotConfigured(
                'This task has no linked PR to merge.',
            )
        user_client = self._user_client_for(project=project, user=actor.user)
        user_client.merge_pull_request(
            repo_full_name, number, merge_method=merge_method, sha=sha,
        )

    def get_pr(self, task) -> GithubPullRequest | None:
        """Live PR details for `task` from GitHub, or None when the
        task isn't linked. Raises `GithubNotConfigured` when the
        project isn't connected."""
        resolved = self._pr_client_for(task)
        if resolved is None:
            return None
        client, repo_full_name, number = resolved
        return client.get_pull_request(repo_full_name, number)

    def get_push_files(self, task, push) -> list:
        """The files one reply's push changed, with their diffs: the branch
        from where it stood before the push to the push, or from its base
        for the first."""
        repo_full_name, installation_id = _ensure_github_configured(project_of(task))
        base = push.before_sha or self.base_of(task)
        return self._github_client_factory(installation_id).compare_commits(repo_full_name, base, push.commit_sha)

    def base_of(self, subject) -> str:
        """The branch a ticket's or a session's branch is cut from: the one a chat chose, or the repository's
        default."""
        repo_full_name, installation_id = _ensure_github_configured(project_of(subject))
        return self._base_with(self._github_client_factory(installation_id), repo_full_name, subject)

    @staticmethod
    def _base_with(client: GithubClient, repo_full_name: str, subject) -> str:
        """`base_of`, read through a client the caller already holds; GitHub is asked only for the default."""
        return getattr(subject, 'base_branch', '') or client.get_repo(repo_full_name).default_branch

    def get_pr_files(self, task) -> list:
        """The changed files on this task's PR, with their diffs.

        For the walkthrough's evidence pane. Read-only and live —
        nothing about a diff is worth persisting, and the apprentice
        should be looking at the change as it stands rather than as it
        stood when the review ran.

        Before a pull request is open, the branch's change against the
        repository's default branch, so the studio shows the teammate's
        pushed work from its first turn.

        Returns `[]` for a task with neither rather than raising: a ticket
        that closes on a written note has no diff, and that is an
        ordinary shape for this pane to render, not an error.
        """
        resolved = self._pr_client_for(task)
        if resolved is not None:
            client, repo_full_name, number = resolved
            return client.list_pull_request_files(repo_full_name, number)
        return self.branch_files(task)

    def branch_files(self, subject) -> list:
        """A ticket's or a project session's branch against its base, file by file with their diffs; `[]` before it
        has a branch."""
        branch = branch_of(subject)
        if not branch:
            return []
        repo_full_name, installation_id = _ensure_github_configured(project_of(subject))
        client = self._github_client_factory(installation_id)
        return client.compare_commits(repo_full_name, self._base_with(client, repo_full_name, subject), branch)

    def _pr_client_for(self, task):
        """`(client, repo, number)` for this task's PR, or `None` when
        it has no PR. Shared by the read actions so the number
        resolution and the connection guard are stated once."""
        number = task.github_pr_number or pr_number_from_url(
            task.github_pr_url or '',
        )
        if not number:
            return None
        repo_full_name, installation_id = _ensure_github_configured(project_of(task))
        return self._github_client_factory(installation_id), repo_full_name, number

    def _user_client_for(
        self, *, project: Project, user: CustomUser,
    ) -> GithubClient:
        """Resolve a user-attributed credential via the registry.

        Runs through the standard `USER_ACTION` chain (OAuth primary,
        App install as durability fallback) and rejects the App-source
        case at the call site — a PR opened under the App would be
        attributed to the reviewer bot, defeating the whole point of
        this method. The user then gets a clean reconnect prompt.

        Going through the registry (instead of reading
        `GithubConnection.access_token` directly) plugs this call site
        into the same preflight + self-heal pipeline everything else
        already uses, so a dead OAuth token gets cleared once instead
        of failing every subsequent create-PR attempt."""
        try:
            credential = self._registry.resolve(
                project=project,
                actor=user,
                purpose=CredentialPurpose.USER_ACTION,
            )
        except NoCredentialAvailable as exc:
            raise NoOAuthGrantError(
                'Reconnect your GitHub account so this action is '
                'attributed to you, not the reviewer bot.',
            ) from exc
        if credential.source is not CredentialSource.OAUTH:
            raise NoOAuthGrantError(
                'Reconnect your GitHub account so this action is '
                'attributed to you, not the reviewer bot.',
            )
        return self._user_client_factory(credential.token)

    def _default_branch(self, client: GithubClient, repo_full_name: str) -> str:
        for branch in client.list_branches(repo_full_name):
            if branch.is_default:
                return branch.name
        raise GithubNotConfigured(
            f'Repo `{repo_full_name}` has no default branch to merge into.',
        )
