"""`GithubClient` — Blacksmith's thin wrapper around githubkit.

Everything the Experience needs from the GitHub REST API funnels
through this class so services never call githubkit (or `requests`)
directly. The win on top of githubkit itself:

  * One auth construction point (`GithubClient(token)`).
  * Domain errors (`GithubClientError` hierarchy) keyed off HTTP
    status, carrying GitHub's own `message` field — the actionable
    thing to show users.
  * Secret encryption (libsodium sealed-box) handled in-class so
    callers don't reimplement it per call site.
  * Surface-area cap: we only expose what Blacksmith uses today; new
    operations are added explicitly.
"""

from __future__ import annotations

import base64
import binascii
import logging
from collections.abc import Iterator
from typing import Any, Callable, TypeVar
from urllib.parse import quote

import httpx
from django.conf import settings
from githubkit import AppAuthStrategy, AppInstallationAuthStrategy, GitHub
from githubkit.exception import RequestError, RequestFailed

from utils.instance import InstanceValues

from clients.github.dtos import (
    CreatedBranch,
    GithubAnnotation,
    GithubBranchInfo,
    GithubCheck,
    GithubCheckReport,
    GithubCommit,
    GithubContentEntry,
    GithubContents,
    GithubInstallation,
    GithubInstallationToken,
    GithubJobFailure,
    GithubOrg,
    GithubPullRequest,
    GithubPullRequestFile,
    GithubRepo,
    GithubUser,
)
from clients.github.errors import (
    GithubAuthError,
    GithubBranchExistsError,
    GithubClientError,
    GithubEmptyRepoError,
    GithubForbiddenError,
    GithubNotFoundError,
    GithubRepoNameTakenError,
    GithubValidationError,
)

__all__ = ['GithubClient']

logger = logging.getLogger('clients.github')

T = TypeVar('T')

#: githubkit's default is no timeout at all, so a GitHub that stops
#: answering holds the worker that asked for as long as the socket
#: stays open. Ten seconds to connect, thirty for anything else.
TIMEOUT = httpx.Timeout(30.0, connect=10.0)


class GithubClient:
    """Token-scoped GitHub client. One instance per logical caller —
    cheap to construct.

    For user-scoped operations (OAuth `repo` etc.) use
    `GithubClient(access_token)`. For App-scoped operations (looking up
    an installation by repo without enumerating) use
    `GithubClient.as_app()`.
    """

    def __init__(self, token: str) -> None:
        self._token = token
        self._gh = GitHub(token, timeout=TIMEOUT)

    @classmethod
    def anonymous(cls) -> 'GithubClient':
        """A client with no credentials: it sees exactly what a visitor
        to github.com sees, which is the question when deciding whether
        to link someone to a repository."""
        instance = cls.__new__(cls)
        instance._token = ''
        instance._gh = GitHub(timeout=TIMEOUT)
        return instance

    @classmethod
    def as_app(cls) -> 'GithubClient':
        """Construct a client authenticated as the Blacksmith GitHub
        App via JWT. Reads credentials from settings:

          * `GITHUB_APP_ID`            — App id (numeric, as string)
          * `GITHUB_APP_PRIVATE_KEY`   — PEM contents, OR
          * `GITHUB_APP_PRIVATE_KEY_PATH` — file path to the PEM

        Raises `GithubClientError` when credentials are missing or the
        key file can't be read.
        """
        app_id, private_key = cls._require_app_credentials()
        instance = cls.__new__(cls)
        instance._token = ''
        instance._gh = GitHub(
            AppAuthStrategy(app_id=str(app_id), private_key=private_key),
            timeout=TIMEOUT,
        )
        return instance

    @classmethod
    def for_installation(cls, installation_id: int) -> 'GithubClient':
        """Construct a client that authenticates as the Blacksmith App's
        installation on a specific repo/account. githubkit handles
        JWT → installation-token exchange internally and refreshes the
        token before expiry.

        This is the right credential for repo *writes* (workflow file,
        secrets) — it carries the App's declared permissions
        (`contents: write`, `actions: write`, …) without depending on
        the apprentice's OAuth scope.
        """
        app_id, private_key = cls._require_app_credentials()
        instance = cls.__new__(cls)
        instance._token = ''
        instance._gh = GitHub(
            AppInstallationAuthStrategy(
                app_id=str(app_id),
                private_key=private_key,
                installation_id=installation_id,
            ),
            timeout=TIMEOUT,
        )
        return instance

    @classmethod
    def mint_installation_token(cls, installation_id: int) -> str:
        """Return a short-lived installation token (≈1h TTL) suitable
        for use as the password portion of an HTTPS git clone URL:

            https://x-access-token:<TOKEN>@github.com/<repo>.git

        Minted fresh on every call via the App's JWT — never stored,
        no refresh logic needed. The right credential for `git clone`
        / `git fetch` against the user's repo: scoped to the
        installation, carries the App's `contents: read` permission,
        and doesn't depend on the apprentice having a live OAuth
        session.
        """
        app_client = cls.as_app()
        response = app_client._call(
            lambda: app_client._gh.rest.apps
            .create_installation_access_token(
                installation_id=installation_id,
            ),
        )
        return response.parsed_data.token

    @classmethod
    def mint_scoped_installation_token(
        cls,
        installation_id: int,
        *,
        repository_ids: list[int] | None = None,
        repositories: list[str] | None = None,
        permissions: dict[str, str] | None = None,
    ) -> GithubInstallationToken:
        """Mint a narrowed installation access token plus its expiry.

        Wraps `POST /app/installations/{id}/access_tokens` with the
        optional `repository_ids` and `permissions` body fields, so the
        returned token carries *less* authority than the App's full
        installation grant. Used by the broker to hand out per-call
        tokens scoped to one repo and minimum permissions — defence in
        depth against the token leaking from a workflow runner.

        Pass `repository_ids` (or `repositories`, by name without the
        owner) to limit the token to a specific set of repos within the
        installation. Pass `permissions` (e.g.
        ``{'pull_requests': 'write', 'contents': 'read'}``) to
        further restrict the granted permissions. Both are subsets of
        the App's existing grant — GitHub rejects requests asking for
        more than the App is configured to grant.

        Mint each call; the broker doesn't cache or refresh.
        """
        app_client = cls.as_app()
        kwargs: dict[str, Any] = {'installation_id': installation_id}
        if repository_ids:
            kwargs['repository_ids'] = repository_ids
        if repositories:
            kwargs['repositories'] = repositories
        if permissions:
            kwargs['permissions'] = permissions
        response = app_client._call(
            lambda: app_client._gh.rest.apps
            .create_installation_access_token(**kwargs),
        )
        data = response.parsed_data
        return GithubInstallationToken(
            token=data.token,
            expires_at=str(data.expires_at),
        )

    @classmethod
    def _require_app_credentials(cls) -> tuple[str, str]:
        app_id = InstanceValues.get('GITHUB_APP_ID')
        private_key = cls._load_app_private_key()
        if not app_id or not private_key:
            raise GithubClientError(
                'GITHUB_APP_ID and GITHUB_APP_PRIVATE_KEY(_PATH) '
                'must be configured for App-authed calls.',
            )
        return str(app_id), private_key

    @staticmethod
    def _load_app_private_key() -> str:
        path = getattr(settings, 'GITHUB_APP_PRIVATE_KEY_PATH', '') or ''
        if path:
            try:
                with open(path, encoding='utf-8') as fh:
                    return fh.read()
            except OSError as exc:
                raise GithubClientError(
                    f'Could not read GITHUB_APP_PRIVATE_KEY_PATH={path!r}: {exc}',
                ) from exc
        return InstanceValues.get('GITHUB_APP_PRIVATE_KEY')

    # ──────────────────────────────────────────────────────────────────
    # User
    # ──────────────────────────────────────────────────────────────────
    def convert_manifest(self, code: str) -> dict:
        """The App GitHub made from a manifest: its id, slug, key and secrets."""
        return self._call(lambda: self._gh.rest.apps.create_from_manifest(code)).json()

    def fetch_user(self) -> GithubUser:
        data = self._call(lambda: self._gh.rest.users.get_authenticated()).parsed_data
        return GithubUser(
            id=int(data.id),
            login=data.login,
            avatar_url=getattr(data, 'avatar_url', '') or '',
        )

    def fetch_orgs(self) -> list[GithubOrg]:
        """Orgs surfaced in the repo picker's scope dropdown.

        Sourced from the GitHub App's installations
        (`/user/installations`) — not `/user/orgs`. We authenticate
        via a GitHub App, whose user-to-server tokens (`ghu_*`)
        ignore OAuth scopes entirely; `/user/orgs` returns `[]`
        regardless of membership unless the App is installed in the
        org AND has Members:Read configured. The installations
        endpoint is the App-native way to enumerate accessible orgs
        — and surfaces exactly the orgs whose repos we can actually
        list, which is the right boundary for the picker.

        Trade-off: an org the user belongs to but hasn't installed
        Blacksmith on doesn't appear here. Correct — we couldn't
        list/fork those orgs' repos anyway.
        """
        data = self._call(
            lambda: self._gh.rest.apps.list_installations_for_authenticated_user(
                per_page=100,
            ),
        ).parsed_data
        installations = getattr(data, 'installations', None) or []
        orgs: list[GithubOrg] = []
        for inst in installations:
            account = getattr(inst, 'account', None)
            if account is None:
                continue
            # User-type installs are the user's personal account —
            # already a separate scope option in the picker.
            if getattr(account, 'type', '') != 'Organization':
                continue
            orgs.append(
                GithubOrg(
                    id=int(account.id),
                    login=account.login,
                    avatar_url=getattr(account, 'avatar_url', '') or '',
                ),
            )
        return orgs

    def fetch_repos(
        self,
        query: str = '',
        *,
        org: str | None = None,
    ) -> list[GithubRepo]:
        """Most-recently-pushed repos for the picker.

        `org=None` lists the authenticated user's own repos
        (`affiliation='owner'`). Pass an org login to list that
        org's repos via `/orgs/{org}/repos` instead. The caller
        (view) knows whether the requested scope is personal or one
        of the user's orgs — the client just routes.
        """
        if org is None:
            data = self._call(
                lambda: self._gh.rest.repos.list_for_authenticated_user(
                    sort='pushed', direction='desc',
                    per_page=30, affiliation='owner',
                ),
            ).parsed_data
        else:
            data = self._call(
                lambda: self._gh.rest.repos.list_for_org(
                    org, sort='pushed', direction='desc', per_page=30,
                ),
            ).parsed_data
        repos = [self._repo_dto(r) for r in data]
        if query:
            needle = query.lower()
            repos = [r for r in repos if needle in r.full_name.lower()]
        return repos

    # ──────────────────────────────────────────────────────────────────
    # Repos
    # ──────────────────────────────────────────────────────────────────
    def create_repo(
        self,
        name: str,
        *,
        private: bool = True,
        description: str = '',
        auto_init: bool = True,
        org: str | None = None,
    ) -> GithubRepo:
        """Create a repository on the authenticated user's account, or
        in `org` when one is named, and return it.

        `auto_init` writes an initial commit. An empty repo has no
        default branch, which every later step (branching a ticket,
        opening a PR) needs, so we start it with one rather than
        discovering the gap at the first push.

        Note for operators: this is a user-to-server call, so the
        GitHub App must hold `Administration: write` on the account and
        the user must have consented to it. Without that GitHub answers
        403 and the caller surfaces `GithubForbiddenError`.
        """
        fields = {'name': name, 'private': private, 'description': description, 'auto_init': auto_init}
        try:
            data = self._call(
                lambda: (
                    self._gh.rest.repos.create_in_org(org, **fields)
                    if org
                    else self._gh.rest.repos.create_for_authenticated_user(**fields)
                ),
            ).parsed_data
        except GithubValidationError as exc:
            # The one create failure the reader can fix themselves,
            # and the commonest: a repository they still have from
            # something they deleted here. Told apart so the caller
            # can say which name, rather than passing on GitHub's
            # "Repository creation failed.: name already exists on
            # this account".
            if 'already exists' in exc.message.lower():
                raise GithubRepoNameTakenError(
                    exc.message, exc.status_code,
                ) from exc
            raise
        return self._repo_dto(data)

    def fork_repo(self, source_full_name: str) -> str:
        """Fork `<owner>/<name>` into the authenticated user's account
        and return the resulting `<owner>/<name>` of the fork.
        """
        owner, name = self._split(source_full_name)
        data = self._call(
            lambda: self._gh.rest.repos.create_fork(owner, name),
        ).parsed_data
        return data.full_name

    def get_repo(self, repo_full_name: str) -> GithubRepo:
        """Fetch the repo metadata. Used by status probes to verify
        that the authenticated principal can still see the repo —
        404 means it's gone (or hidden from this token), 403 means
        access was revoked. Either way the caller knows the repo is
        not actionable.
        """
        owner, name = self._split(repo_full_name)
        data = self._call(
            lambda: self._gh.rest.repos.get(owner, name),
        ).parsed_data
        return self._repo_dto(data)

    def repo_exists(self, repo_full_name: str) -> bool:
        try:
            self.get_repo(repo_full_name)
        except GithubNotFoundError:
            return False
        return True

    def add_collaborator(
        self, repo_full_name: str, username: str, *, permission: str = 'push',
    ) -> None:
        """Invite `username` as a collaborator on the repo with the
        given permission (`pull` | `push` | `admin`). Idempotent —
        GitHub returns 204 (no-op) when the user is already a
        collaborator, or 201 with a pending invitation otherwise. Must
        be called with a token that has admin on the repo (the owner's
        OAuth token)."""
        owner, name = self._split(repo_full_name)
        self._call(
            lambda: self._gh.rest.repos.add_collaborator(
                owner, name, username, permission=permission,
            ),
        )

    def remove_collaborator(self, repo_full_name: str, username: str) -> None:
        """Drop `username` from the repo's collaborators. Idempotent —
        GitHub returns 204 whether or not the user was a collaborator.
        Must be called with the owner's OAuth token."""
        owner, name = self._split(repo_full_name)
        self._call(
            lambda: self._gh.rest.repos.remove_collaborator(
                owner, name, username,
            ),
        )

    # ──────────────────────────────────────────────────────────────────
    # Branches
    # ──────────────────────────────────────────────────────────────────
    def list_branches(self, repo_full_name: str) -> list[GithubBranchInfo]:
        """Every branch on the repo, default first then alphabetical."""
        owner, name = self._split(repo_full_name)

        repo_data = self._call(
            lambda: self._gh.rest.repos.get(owner, name),
        ).parsed_data
        default_branch = getattr(repo_data, 'default_branch', '') or ''

        results: list[GithubBranchInfo] = []
        page = 1
        while True:
            data = self._call(
                lambda p=page: self._gh.rest.repos.list_branches(
                    owner, name, per_page=100, page=p,
                ),
            ).parsed_data
            batch = list(data or [])
            for b in batch:
                b_name = getattr(b, 'name', '') or ''
                results.append(GithubBranchInfo(
                    name=b_name,
                    commit_sha=getattr(
                        getattr(b, 'commit', None), 'sha', '',
                    ) or '',
                    is_default=(b_name == default_branch),
                    is_protected=bool(getattr(b, 'protected', False)),
                ))
            if len(batch) < 100:
                break
            page += 1

        results.sort(key=lambda b: (not b.is_default, b.name.lower()))
        return results

    def create_branch_from(
        self,
        repo_full_name: str,
        branch_name: str,
        from_branch: str | None = None,
    ) -> CreatedBranch:
        """Create `branch_name` off `from_branch`. Defaults to the
        repo's default branch when `from_branch` is None or blank."""
        owner, name = self._split(repo_full_name)

        source_branch = (from_branch or '').strip()
        if not source_branch:
            repo_data = self._call(
                lambda: self._gh.rest.repos.get(owner, name),
            ).parsed_data
            source_branch = getattr(repo_data, 'default_branch', '') or ''
            if not source_branch:
                raise GithubClientError(
                    f'Repo `{repo_full_name}` has no default branch.',
                )

        # `repos.get_branch` returns the tip SHA directly under
        # `.commit.sha`. The lower-level `git.get_ref` works too but
        # githubkit's response model leaves `.object` as None on some
        # responses (lib quirk we hit on a freshly-pushed `main`).
        try:
            branch_data = self._call(
                lambda: self._gh.rest.repos.get_branch(
                    owner, name, source_branch,
                ),
            ).parsed_data
        except GithubNotFoundError as exc:
            if from_branch:
                raise GithubNotFoundError(
                    f'Source branch `{source_branch}` not found on '
                    f'`{repo_full_name}`.',
                    exc.status_code,
                ) from exc
            raise GithubEmptyRepoError(
                f'Repo `{repo_full_name}` has no commits yet — add a '
                'first commit on GitHub and try again.',
                exc.status_code,
            ) from exc
        except GithubClientError as exc:
            if exc.status_code == 409 or 'empty' in exc.message.lower():
                raise GithubEmptyRepoError(
                    f'Repo `{repo_full_name}` has no commits yet — add '
                    'a first commit on GitHub and try again.',
                    exc.status_code,
                ) from exc
            raise

        base_sha = getattr(getattr(branch_data, 'commit', None), 'sha', '')
        if not base_sha:
            raise GithubEmptyRepoError(
                f'Source branch `{source_branch}` on `{repo_full_name}` '
                'has no commits.',
            )

        try:
            created = self._call(
                lambda: self._gh.rest.git.create_ref(
                    owner,
                    name,
                    ref=f'refs/heads/{branch_name}',
                    sha=base_sha,
                ),
            ).parsed_data
        except GithubValidationError as exc:
            if 'already exists' in exc.message.lower():
                raise GithubBranchExistsError(
                    exc.message, exc.status_code,
                ) from exc
            raise

        created_ref = getattr(created, 'ref', f'refs/heads/{branch_name}')
        created_sha = (
            getattr(getattr(created, 'object', None), 'sha', '') or base_sha
        )
        return CreatedBranch(
            ref=created_ref,
            sha=created_sha,
            source_branch=source_branch,
        )

    # ──────────────────────────────────────────────────────────────────
    # Pull requests
    # ──────────────────────────────────────────────────────────────────
    def create_pull_request(
        self,
        repo_full_name: str,
        *,
        head: str,
        base: str,
        title: str,
        body: str = '',
        draft: bool = False,
    ) -> GithubPullRequest:
        """Open a PR from `head` into `base`. `head` is a branch name
        on the same repo (cross-fork PRs aren't a Blacksmith flow)."""
        owner, name = self._split(repo_full_name)
        payload: dict[str, Any] = {
            'title': title,
            'head': head,
            'base': base,
            'body': body,
            'draft': draft,
        }
        data = self._call(
            lambda: self._gh.rest.pulls.create(owner, name, **payload),
        ).parsed_data
        return self._pull_request_dto(data)

    def find_open_pull_request(self, repo_full_name: str, *, head: str) -> GithubPullRequest | None:
        """The open PR from `head` on this repo, or None. GitHub allows one
        open PR per head and base, so the first is the one."""
        owner, name = self._split(repo_full_name)
        found = self._call(
            lambda: self._gh.rest.pulls.list(owner, name, state='open', head=f'{owner}:{head}', per_page=1),
        ).parsed_data
        return self._pull_request_dto(found[0]) if found else None

    def get_pull_request(
        self, repo_full_name: str, number: int,
    ) -> GithubPullRequest:
        owner, name = self._split(repo_full_name)
        data = self._call(
            lambda: self._gh.rest.pulls.get(owner, name, number),
        ).parsed_data
        return self._pull_request_dto(data)

    def list_checks(self, repo_full_name: str, ref: str) -> list[GithubCheck]:
        """Every CI check on `ref`: its check runs, then the statuses
        services reported the older way, as one list."""
        owner, name = self._split(repo_full_name)
        runs = self._call(
            lambda: self._gh.rest.checks.list_for_ref(owner, name, ref, per_page=100),
        ).parsed_data
        statuses = self._call(
            lambda: self._gh.rest.repos.get_combined_status_for_ref(owner, name, ref, per_page=100),
        ).parsed_data
        checks = [
            GithubCheck(
                name=getattr(run, 'name', '') or '',
                status=getattr(run, 'status', '') or '',
                conclusion=getattr(run, 'conclusion', '') or '',
                url=getattr(run, 'html_url', '') or getattr(run, 'details_url', '') or '',
                started_at=str(run.started_at) if getattr(run, 'started_at', None) else None,
                completed_at=str(run.completed_at) if getattr(run, 'completed_at', None) else None,
                id=int(getattr(run, 'id', 0) or 0),
                app=getattr(getattr(run, 'app', None), 'slug', '') or '',
            )
            for run in getattr(runs, 'check_runs', []) or []
        ]
        for status in getattr(statuses, 'statuses', []) or []:
            state = getattr(status, 'state', '') or ''
            done = state != 'pending'
            checks.append(GithubCheck(
                name=getattr(status, 'context', '') or '',
                status='completed' if done else 'in_progress',
                conclusion={'success': 'success', 'failure': 'failure', 'error': 'failure'}.get(state, '') if done else '',
                url=getattr(status, 'target_url', '') or '',
                started_at=str(status.created_at) if getattr(status, 'created_at', None) else None,
                completed_at=str(status.updated_at) if done and getattr(status, 'updated_at', None) else None,
            ))
        return checks

    def set_commit_status(
        self, repo_full_name: str, sha: str, *, state: str, context: str, description: str, target_url: str = '',
    ) -> None:
        """Report `state` (`pending`, `success`, `failure`, `error`) on `sha` under `context`, replacing what that
        context said before. Needs Commit statuses write access."""
        owner, name = self._split(repo_full_name)
        body: dict[str, Any] = {'state': state, 'context': context, 'description': description[:140]}
        if target_url:
            body['target_url'] = target_url
        self._call(lambda: self._gh.rest.repos.create_commit_status(owner, name, sha, **body))

    def check_report(self, repo_full_name: str, check_run_id: int) -> GithubCheckReport:
        """A check run's title, summary and the problems it pinned to lines."""
        owner, name = self._split(repo_full_name)
        run = self._call(lambda: self._gh.rest.checks.get(owner, name, check_run_id)).parsed_data
        notes = self._call(
            lambda: self._gh.rest.checks.list_annotations(owner, name, check_run_id, per_page=50),
        ).parsed_data
        output = getattr(run, 'output', None)
        return GithubCheckReport(
            title=getattr(output, 'title', '') or '',
            summary=getattr(output, 'summary', '') or '',
            annotations=[
                GithubAnnotation(
                    path=getattr(note, 'path', '') or '',
                    line=int(getattr(note, 'start_line', 0) or 0),
                    level=getattr(note, 'annotation_level', '') or '',
                    message=getattr(note, 'message', '') or '',
                )
                for note in notes or []
            ],
        )

    def job_failure(self, repo_full_name: str, job_id: int, *, tail_lines: int = 80) -> GithubJobFailure | None:
        """The step a GitHub Actions job failed on, and the last lines of its
        log. None when no step failed."""
        owner, name = self._split(repo_full_name)
        job = self._call(lambda: self._gh.rest.actions.get_job_for_workflow_run(owner, name, job_id)).parsed_data
        failed = next(
            (step for step in getattr(job, 'steps', None) or [] if getattr(step, 'conclusion', '') == 'failure'),
            None,
        )
        if failed is None:
            return None
        log = self._call(lambda: self._gh.rest.actions.download_job_logs_for_workflow_run(owner, name, job_id)).text
        return GithubJobFailure(
            step=getattr(failed, 'name', '') or '',
            log_tail='\n'.join(log.splitlines()[-tail_lines:]),
        )

    def merge_pull_request(
        self,
        repo_full_name: str,
        number: int,
        *,
        merge_method: str = 'merge',
        commit_title: str = '',
        commit_message: str = '',
        sha: str = '',
    ) -> None:
        """Merge `number` into its base branch. With `sha`, only while that commit is still the head: GitHub answers
        409 when the branch moved.

        `merge_method` is `merge` / `squash` / `rebase` — GitHub picks
        `merge` by default. 405 ("PR is not mergeable") and 409 ("head
        branch was modified") come back as `GithubValidationError`
        with GitHub's own message so the caller can surface it to the
        apprentice verbatim."""
        owner, name = self._split(repo_full_name)
        payload: dict[str, Any] = {'merge_method': merge_method}
        if commit_title:
            payload['commit_title'] = commit_title
        if commit_message:
            payload['commit_message'] = commit_message
        if sha:
            payload['sha'] = sha
        try:
            self._call(
                lambda: self._gh.rest.pulls.merge(
                    owner, name, number, **payload,
                ),
            )
        except GithubClientError as exc:
            if exc.status_code in (405, 409):
                raise GithubValidationError(exc.message, exc.status_code) from exc
            raise

    def list_pull_request_files(
        self,
        repo_full_name: str,
        number: int,
        *,
        per_page: int = 100,
        max_files: int = 300,
    ) -> list[GithubPullRequestFile]:
        """Return the changed files on a PR with their unified-diff
        patches.

        Used by the PR reviewer so the LLM only ever sees the diff —
        not full file contents. Paginates because GitHub caps each
        page at 100 entries; bails after `max_files` so a 5000-file PR
        doesn't push the agent into a useless 50× cost spike (the gate
        already refuses empty diffs; an upper bound here protects
        against the opposite extreme).
        """
        owner, name = self._split(repo_full_name)
        out: list[GithubPullRequestFile] = []
        page = 1
        while len(out) < max_files:
            data = self._call(
                lambda p=page: self._gh.rest.pulls.list_files(
                    owner, name, number, per_page=per_page, page=p,
                ),
            ).parsed_data or []
            if not data:
                break
            for raw in data:
                if len(out) >= max_files:
                    break
                out.append(self._pull_request_file_dto(raw))
            if len(data) < per_page:
                break
            page += 1
        return out

    def compare_commits(
        self,
        repo_full_name: str,
        base_sha: str,
        head_sha: str,
    ) -> list[GithubPullRequestFile]:
        """Return the files changed between two commits, with each
        file's unified-diff patch.

        Used by the reviewer's incremental filter: given the sha of the
        last review round and the current head, we compute which lines
        actually moved in this push and drop any new finding anchored
        outside that set. Same DTO shape as `list_pull_request_files`
        so the same diff parser reads it.
        """
        owner, name = self._split(repo_full_name)
        data = self._call(
            lambda: self._gh.rest.repos.compare_commits(
                owner, name, f'{base_sha}...{head_sha}',
            ),
        ).parsed_data
        files = getattr(data, 'files', None) or []
        return [self._pull_request_file_dto(f) for f in files]

    def count_pull_request_files(
        self, repo_full_name: str, number: int, *, per_page: int = 30,
    ) -> int:
        """Return the count of files changed on a PR.

        Cheap probe used by the in-review gate to refuse review on a
        PR with an empty diff (apprentice opened the PR without
        pushing any commits past `base`). Uses `per_page` rather than
        iterating every page because all the gate needs is "is the
        count zero or non-zero" — a single page tells us that with
        one round-trip.
        """
        owner, name = self._split(repo_full_name)
        data = self._call(
            lambda: self._gh.rest.pulls.list_files(
                owner, name, number, per_page=per_page,
            ),
        ).parsed_data
        return len(data or [])

    def get_raw_content(
        self, repo_full_name: str, path: str, ref: str,
    ) -> str | None:
        """Read a file from a repo at a specific ref, as raw bytes
        decoded to text. Returns `None` for 404 — callers treat that
        as "the optional file isn't there" rather than an error.

        Used by the PR reviewer to read the repo's `.blacksmith/
        REVIEW.md` (per-repo review rules) at the PR head SHA, so
        the apprentice's own rules layer into Lars's voice instead
        of overriding it.
        """
        owner, name = self._split(repo_full_name)
        try:
            response = self._gh.request(
                'GET',
                f'/repos/{owner}/{name}/contents/{path}',
                params={'ref': ref},
                headers={'Accept': 'application/vnd.github.raw'},
            )
        except RequestFailed as exc:
            if exc.response.status_code == 404:
                return None
            raise GithubClientError(str(exc), exc.response.status_code) from exc
        return response.text

    def get_contents(self, repo_full_name: str, path: str, ref: str) -> GithubContents | None:
        """What is at `path` in the repository at `ref`: a folder's
        entries, or a file with its bytes. `None` for nothing there.
        One request either way; a file over GitHub's megabyte comes
        back with its size and no bytes, so the caller can refuse it
        without downloading it."""
        owner, name = self._split(repo_full_name)
        try:
            response = self._gh.request(
                'GET', f'/repos/{owner}/{name}/contents/{quote(path.strip("/"), safe="/")}'.rstrip('/'), params={'ref': ref},
            )
        except RequestFailed as exc:
            if exc.response.status_code == 404:
                return None
            raise self._translate(exc) from exc
        body = response.json()
        if isinstance(body, list):
            return GithubContents(
                is_dir=True,
                entries=tuple(
                    GithubContentEntry(name=item.get('name', ''), type=item.get('type', ''), size=item.get('size') or 0)
                    for item in body
                ),
            )
        if body.get('type') != 'file':
            return GithubContents(is_dir=False, is_file=False)
        return GithubContents(is_dir=False, size=body.get('size') or 0, data=self._decoded(body))

    @staticmethod
    def _decoded(body: dict[str, Any]) -> bytes | None:
        """A file's bytes from a contents answer, or None when GitHub left them out (over a megabyte) or sent them in a
        shape this cannot read. An empty file is empty bytes, not None."""
        if body.get('encoding') != 'base64' or body.get('content') is None:
            return None
        try:
            return base64.b64decode(body['content'])
        except (binascii.Error, ValueError):
            return None

    def branch_exists(self, repo_full_name: str, branch: str) -> bool:
        """Whether the branch is on the repository still: a ticket's is deleted once its pull request is merged."""
        owner, name = self._split(repo_full_name)
        try:
            self._gh.request('GET', f'/repos/{owner}/{name}/branches/{quote(branch, safe="")}')
        except RequestFailed as exc:
            if exc.response.status_code == 404:
                return False
            raise self._translate(exc) from exc
        return True

    def get_commit(self, repo_full_name: str, ref: str) -> GithubCommit:
        """One commit: its sha, its message and who wrote it."""
        owner, name = self._split(repo_full_name)
        data = self._call(lambda: self._gh.rest.repos.get_commit(owner, name, ref)).parsed_data
        commit = getattr(data, 'commit', None)
        author = getattr(data, 'author', None)
        return GithubCommit(
            sha=getattr(data, 'sha', '') or '',
            message=getattr(commit, 'message', '') or '',
            author=getattr(author, 'login', '') or getattr(getattr(commit, 'author', None), 'name', '') or '',
        )

    def archive_link(self, repo_full_name: str, ref: str) -> str:
        """Where the tarball of `ref` can be downloaded without a token.

        GitHub answers with a redirect to a link that carries its own
        credential and stops working within minutes. The redirect is
        followed with the body left unread, so only the address is kept.
        """
        owner, name = self._split(repo_full_name)
        response = self._call(
            lambda: self._gh.request('GET', f'/repos/{owner}/{name}/tarball/{ref}', stream=True),
        )
        try:
            return str(response.raw_response.url)
        finally:
            response.raw_response.close()

    def list_issue_comments(
        self,
        repo_full_name: str,
        number: int,
        *,
        per_page: int = 100,
    ) -> list[dict[str, Any]]:
        """List the comments on a PR (issues + PRs share the same
        comment surface in GitHub's API). Returns the raw dicts so
        the reviewer's conversation builder can read `user.login`
        and `body` without a DTO that strands extra fields."""
        owner, name = self._split(repo_full_name)
        data = self._call(
            lambda: self._gh.rest.issues.list_comments(
                owner, name, number, per_page=per_page,
            ),
        ).parsed_data
        return [self._issue_comment_dict(c) for c in (data or [])]

    def list_review_comments(
        self,
        repo_full_name: str,
        number: int,
        *,
        per_page: int = 100,
    ) -> list[dict[str, Any]]:
        """List the inline PR review comments — the bot's findings
        and any threaded replies. Distinct from `list_issue_comments`,
        which returns PR-thread comments (issue-comment surface). Used
        by the reviewer's prior-review context so it can see what it
        already said and how the apprentice replied."""
        owner, name = self._split(repo_full_name)
        data = self._call(
            lambda: self._gh.rest.pulls.list_review_comments(
                owner, name, number, per_page=per_page,
            ),
        ).parsed_data
        return [self._review_comment_dict(c) for c in (data or [])]

    def create_issue_comment(
        self, repo_full_name: str, number: int, body: str,
    ) -> None:
        """Post a comment on a PR thread (e.g. the reviewer replying
        to the apprentice's pushback). Goes through the installation
        token so the post appears under the App's `[bot]` identity."""
        owner, name = self._split(repo_full_name)
        self._call(
            lambda: self._gh.rest.issues.create_comment(
                owner, name, number, body=body,
            ),
        )

    def create_review(
        self,
        repo_full_name: str,
        number: int,
        *,
        commit_id: str,
        body: str,
        event: str = 'COMMENT',
        comments: list[dict[str, Any]] | None = None,
    ) -> None:
        """Post a PR review under whatever identity this client holds.

        `event` is one of `'COMMENT'` / `'REQUEST_CHANGES'` / `'APPROVE'`
        — GitHub's vocabulary, surfaced verbatim. `comments` are
        anchored inline review comments shaped as
        ``{'path': str, 'line': int, 'side': 'RIGHT'|'LEFT', 'body': str}``.
        Pass `None` (or `[]`) for a top-level review without inline
        threads.

        The review is attributed to whichever identity the client was
        constructed for — when called via `for_installation(...)` the
        post appears under the App's `[bot]` identity (which is the
        whole point of going through an installation token).
        """
        owner, name = self._split(repo_full_name)
        payload: dict[str, Any] = {
            'commit_id': commit_id,
            'body': body,
            'event': event,
        }
        if comments:
            payload['comments'] = comments
        self._call(
            lambda: self._gh.rest.pulls.create_review(
                owner, name, number, **payload,
            ),
        )

    # ──────────────────────────────────────────────────────────────────
    # Installations
    # ──────────────────────────────────────────────────────────────────
    def get_repo_installation(
        self, repo_full_name: str,
    ) -> GithubInstallation | None:
        """Return the installation of *our* App on `repo_full_name`, or
        `None` when not installed. One API call, no repo enumeration.
        Requires App-JWT auth — call via `GithubClient.as_app()`.
        """
        owner, name = self._split(repo_full_name)
        try:
            data = self._call(
                lambda: self._gh.rest.apps.get_repo_installation(owner, name),
            ).parsed_data
        except GithubNotFoundError:
            return None
        return self._installation_dto(data)

    def get_user_installation(self, login: str) -> GithubInstallation | None:
        """Our App's installation on a personal account, or `None` when
        it is not installed there. Requires App-JWT auth: call via
        `GithubClient.as_app()`."""
        try:
            data = self._call(
                lambda: self._gh.rest.apps.get_user_installation(login),
            ).parsed_data
        except GithubNotFoundError:
            return None
        return self._installation_dto(data)

    def add_repo_to_installation(self, installation_id: int, repository_id: int) -> None:
        """Put a repository into an installation limited to selected
        repositories. With the account owner's user-to-server token;
        GitHub allows it for a repository they administer. A no-op for
        one already in it, and for an installation on all repositories."""
        self._call(
            lambda: self._gh.rest.apps.add_repo_to_installation_for_authenticated_user(
                installation_id, repository_id,
            ),
        )

    # `/user/installations` only works with a GitHub App user-to-server
    # token; with a plain OAuth App token GitHub returns an empty list.
    # The webhook handler is the authoritative path either way; this
    # is a best-effort sync check.
    def list_user_installations(self) -> list[GithubInstallation]:
        data = self._call(
            lambda: self._gh.rest.apps.list_installations_for_authenticated_user(
                per_page=100,
            ),
        ).parsed_data
        return [self._installation_dto(i) for i in data.installations or []]

    def iter_installation_repos(
        self, installation_id: int,
    ) -> Iterator[GithubRepo]:
        """Yield every repo accessible to a user-visible installation,
        across pages.
        """
        page = 1
        while True:
            data = self._call(
                lambda: self._gh.rest.apps.list_installation_repos_for_authenticated_user(
                    installation_id, per_page=100, page=page,
                ),
            ).parsed_data
            for repo in data.repositories or []:
                yield self._repo_dto(repo)
            if page * 100 >= (data.total_count or 0):
                return
            page += 1

    def installation_covers_repo(
        self, installation_id: int, repo_full_name: str,
    ) -> bool:
        target = repo_full_name.lower()
        for repo in self.iter_installation_repos(installation_id):
            if repo.full_name.lower() == target:
                return True
        return False

    # ──────────────────────────────────────────────────────────────────
    # internals
    # ──────────────────────────────────────────────────────────────────
    @staticmethod
    def _split(repo_full_name: str) -> tuple[str, str]:
        if '/' not in repo_full_name:
            raise GithubClientError(
                f'Expected `<owner>/<name>`, got {repo_full_name!r}.',
            )
        owner, name = repo_full_name.split('/', 1)
        return owner, name

    @staticmethod
    def _repo_dto(r: Any) -> GithubRepo:
        return GithubRepo(
            id=int(r.id),
            full_name=r.full_name,
            name=r.name,
            description=getattr(r, 'description', '') or '',
            private=bool(getattr(r, 'private', False)),
            html_url=getattr(r, 'html_url', '') or '',
            pushed_at=str(r.pushed_at) if getattr(r, 'pushed_at', None) else None,
            default_branch=getattr(r, 'default_branch', '') or '',
            language=getattr(r, 'language', '') or '',
        )

    @staticmethod
    def _pull_request_dto(p: Any) -> GithubPullRequest:
        head = getattr(p, 'head', None)
        head_ref = getattr(head, 'ref', '') or ''
        head_sha = getattr(head, 'sha', '') or ''
        base_ref = getattr(getattr(p, 'base', None), 'ref', '') or ''
        return GithubPullRequest(
            number=int(p.number),
            url=getattr(p, 'html_url', '') or '',
            title=getattr(p, 'title', '') or '',
            state=getattr(p, 'state', '') or '',
            merged=bool(getattr(p, 'merged', False)),
            draft=bool(getattr(p, 'draft', False)),
            head_ref=head_ref,
            head_sha=head_sha,
            base_ref=base_ref,
            merged_at=str(p.merged_at) if getattr(p, 'merged_at', None) else None,
            closed_at=str(p.closed_at) if getattr(p, 'closed_at', None) else None,
            updated_at=str(p.updated_at) if getattr(p, 'updated_at', None) else None,
            mergeable_state=getattr(p, 'mergeable_state', '') or '',
        )

    @staticmethod
    def _issue_comment_dict(c: Any) -> dict[str, Any]:
        user = getattr(c, 'user', None)
        return {
            'id': int(getattr(c, 'id', 0) or 0),
            'body': getattr(c, 'body', '') or '',
            'user_login': getattr(user, 'login', '') if user else '',
            'created_at': str(getattr(c, 'created_at', '') or ''),
        }

    @staticmethod
    def _review_comment_dict(c: Any) -> dict[str, Any]:
        """Inline review comment shape — richer than the issue-comment
        dict because callers need `path`, `line`, and the reply chain
        (`in_reply_to_id`) to group findings + dev responses."""
        user = getattr(c, 'user', None)
        line = getattr(c, 'line', None)
        if line is None:
            line = getattr(c, 'original_line', None)
        return {
            'id': int(getattr(c, 'id', 0) or 0),
            'in_reply_to_id': (
                int(getattr(c, 'in_reply_to_id', 0) or 0) or None
            ),
            'path': getattr(c, 'path', '') or '',
            'line': int(line) if line is not None else None,
            'body': getattr(c, 'body', '') or '',
            'user_login': getattr(user, 'login', '') if user else '',
            'created_at': str(getattr(c, 'created_at', '') or ''),
            'commit_id': getattr(c, 'commit_id', '') or '',
        }

    @staticmethod
    def _pull_request_file_dto(f: Any) -> GithubPullRequestFile:
        patch = getattr(f, 'patch', None)
        return GithubPullRequestFile(
            path=getattr(f, 'filename', '') or '',
            status=getattr(f, 'status', '') or '',
            additions=int(getattr(f, 'additions', 0) or 0),
            deletions=int(getattr(f, 'deletions', 0) or 0),
            patch=str(patch) if patch else None,
            sha=str(getattr(f, 'sha', '') or ''),
        )

    @staticmethod
    def _installation_dto(i: Any) -> GithubInstallation:
        account = getattr(i, 'account', None)
        account_login = ''
        if account is not None:
            account_login = getattr(account, 'login', '') or ''
        return GithubInstallation(
            id=int(i.id),
            app_slug=getattr(i, 'app_slug', '') or '',
            account_login=account_login,
            repository_selection=getattr(i, 'repository_selection', '') or '',
        )

    def _call(self, fn: Callable[[], T]) -> T:
        try:
            return fn()
        except RequestFailed as exc:
            raise self._translate(exc) from exc
        except RequestError as exc:
            # `RequestError` wraps failures that happened *during*
            # githubkit's send pipeline rather than as a clean HTTP
            # response. The common case for us is the App-installation
            # auth flow returning 404 (installation gone / suspended)
            # while trying to mint an installation token — that comes
            # back with a `RequestFailed` as `__cause__`. Re-translate
            # so callers get a proper domain error instead of a raw
            # httpx exception, and tag it as an auth error so views can
            # self-heal (e.g. null a stale `github_installation_id`).
            cause = exc.__cause__
            if isinstance(cause, RequestFailed):
                inner = self._translate(cause)
                if inner.status_code in (401, 403, 404):
                    raise GithubAuthError(inner.message, inner.status_code) from exc
                raise inner from exc
            raise GithubClientError(str(exc) or 'GitHub request failed.') from exc

    @staticmethod
    def _translate(exc: RequestFailed) -> GithubClientError:
        response = exc.response
        status = response.status_code
        message = GithubClient._extract_message(response) or (
            f'GitHub returned an unexpected error ({status}).'
        )
        if status == 401:
            return GithubAuthError(message, status)
        if status == 403:
            return GithubForbiddenError(message, status)
        if status == 404:
            return GithubNotFoundError(message, status)
        if status == 422:
            return GithubValidationError(message, status)
        return GithubClientError(message, status)

    @staticmethod
    def _extract_message(response: Any) -> str | None:
        try:
            body = response.json()
        except Exception:  # pragma: no cover — defensive
            return None
        if not isinstance(body, dict):
            return None
        outer = str(body.get('message') or '').strip()
        details: list[str] = []
        for err in body.get('errors') or []:
            if isinstance(err, dict):
                detail = (err.get('message') or err.get('code') or '').strip()
            else:
                detail = str(err).strip()
            if detail and detail not in details:
                details.append(detail)
        if outer and details:
            return f'{outer}: {"; ".join(details)}'
        return outer or (details[0] if details else None)
