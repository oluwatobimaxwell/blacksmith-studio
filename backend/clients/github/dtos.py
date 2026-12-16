"""Tiny, framework-neutral data classes returned by `GithubClient`.

These exist so callers don't depend on githubkit's generated types —
the surface we expose only carries the fields Blacksmith actually
reads. If we ever swap libraries, this file is the contract.
"""

from __future__ import annotations

from dataclasses import dataclass

__all__ = [
    'GithubUser',
    'GithubOrg',
    'GithubRepo',
    'GithubInstallation',
    'GithubInstallationToken',
    'GithubBranchInfo',
    'GithubCommit',
    'CreatedBranch',
    'GithubPullRequest',
]


@dataclass(frozen=True, slots=True)
class GithubUser:
    id: int
    login: str
    avatar_url: str


@dataclass(frozen=True, slots=True)
class GithubOrg:
    """An organization the authenticated user belongs to — the
    minimal fields the repo-picker scope dropdown needs."""

    id: int
    login: str
    avatar_url: str


@dataclass(frozen=True, slots=True)
class GithubRepo:
    id: int
    full_name: str
    name: str
    description: str
    private: bool
    html_url: str
    pushed_at: str | None
    default_branch: str
    language: str


@dataclass(frozen=True, slots=True)
class GithubInstallation:
    """An installation of a GitHub App on a user or org account."""

    id: int
    app_slug: str
    account_login: str
    repository_selection: str  # 'all' | 'selected'


@dataclass(frozen=True, slots=True)
class GithubInstallationToken:
    """A short-lived installation access token plus its expiry.

    Returned by the token broker so callers can both *use* the token
    (`Authorization: Bearer <token>` on GitHub API calls) and *report*
    its expiry to the caller for audit / cache decisions. `expires_at`
    is GitHub's own ISO-8601 timestamp (≈1 hour from mint time).
    """

    token: str
    expires_at: str


@dataclass(frozen=True, slots=True)
class GithubPullRequestFile:
    """One file on a PR — what the reviewer needs to see, and nothing
    else.

    `patch` is the unified-diff hunks GitHub returns for the file
    (``None`` when the file is too large for GitHub to inline a diff,
    or when it's binary). The reviewer should treat any file with no
    patch as out-of-scope rather than fetching the full blob.
    """

    path: str
    status: str  # 'added' | 'modified' | 'removed' | 'renamed' | 'copied'
    additions: int
    deletions: int
    patch: str | None
    #: The file's content as it now stands, by its blob sha: the same while the file is untouched, so a reader can tell
    #: whether it changed since they last looked. Empty for a removed file.
    sha: str = ''


@dataclass(frozen=True, slots=True)
class GithubBranchInfo:
    name: str
    commit_sha: str
    is_default: bool
    is_protected: bool


@dataclass(frozen=True, slots=True)
class GithubCommit:
    sha: str
    message: str
    author: str


@dataclass(frozen=True, slots=True)
class CreatedBranch:
    ref: str
    sha: str
    source_branch: str


@dataclass(frozen=True, slots=True)
class GithubPullRequest:
    """A pull request as Blacksmith reads it. `state` is GitHub's raw
    ``open`` / ``closed`` — pair with ``merged`` to render
    open / merged / closed in one go.

    `head_sha` is the SHA of the head commit at the moment of fetch.
    It moves whenever the apprentice pushes more commits to the branch
    — pin it as a local for the duration of one operation rather than
    re-reading the field across an async boundary.
    """

    number: int
    url: str
    title: str
    state: str
    merged: bool
    draft: bool
    head_ref: str
    head_sha: str
    base_ref: str
    merged_at: str | None
    closed_at: str | None
    updated_at: str | None
    #: GitHub's word on merging: `clean`, `dirty` (conflicts), `blocked`,
    #: `behind`, `unstable`, `draft`, or `unknown` while it is still working it out.
    mergeable_state: str = ''


@dataclass(frozen=True, slots=True)
class GithubCheck:
    """One CI check on a commit, from either of GitHub's two sources: a
    check run, or a status a service reported the older way."""

    name: str
    #: `queued`, `in_progress` or `completed`; a status that is `pending` reads as `in_progress`.
    status: str
    #: How a completed check ended: `success`, `failure`, `neutral`,
    #: `cancelled`, `skipped`, `timed_out`, `action_required`, `stale`. '' until then.
    conclusion: str
    url: str
    started_at: str | None
    completed_at: str | None
    #: The check run's id, for reading its report; 0 for a status reported the older way.
    id: int = 0
    #: The app that ran it: `github-actions` for a job whose steps and log can be read.
    app: str = ''


@dataclass(frozen=True, slots=True)
class GithubAnnotation:
    """One problem a check pinned to a line: a failed assertion, a lint error."""

    path: str
    line: int
    level: str
    message: str


@dataclass(frozen=True, slots=True)
class GithubCheckReport:
    """What a check run said about itself."""

    title: str
    summary: str
    annotations: list[GithubAnnotation]


@dataclass(frozen=True, slots=True)
class GithubJobFailure:
    """Where a GitHub Actions job failed: the step, and the end of its log."""

    step: str
    log_tail: str


@dataclass(frozen=True, slots=True)
class GithubContentEntry:
    """One entry of a folder in a repository at a ref."""

    name: str
    #: `file`, `dir`, `symlink` or `submodule`, as GitHub says.
    type: str
    size: int


@dataclass(frozen=True, slots=True)
class GithubContents:
    """What is at one path of a repository at a ref: a folder's entries, or a file's size and bytes. `data` is None for
    a file GitHub would not send whole, over a megabyte."""

    is_dir: bool
    entries: tuple[GithubContentEntry, ...] = ()
    size: int = 0
    data: bytes | None = None
    #: A file of text or bytes. False for a symlink or a submodule, which have nothing of their own to show.
    is_file: bool = True
