"""`GithubManager` — everything GitHub for one project.

Callers hand it a project and ask for a repository that is present and
current, for pull request data, or for a review to be posted. They
never see a token, a URL, or a git command. That is the boundary the
package is built around: credentials are resolved here and nowhere
else.

Which credential depends on who is asking, which is why the user is
given once at construction rather than per call. A person triggering
something from the UI gets `USER_ACTION` — their own OAuth first, the
App install behind it — so their GitHub permissions are the ones that
apply. Anything running unattended gets `BACKGROUND`, which is
App-install only, because there is nobody to fall back to.

Given once because it is a property of who this manager is working
for, not of any single call. A per-call user is one that gets
forgotten on the calls nobody thought about.
"""

from __future__ import annotations

import logging
from pathlib import Path
from typing import TYPE_CHECKING, Any

from apps.github.credentials import (
    CredentialPurpose,
    CredentialRegistry,
    NoCredentialAvailable,
    RepoCredential,
)
from apps.projects.models import Project

from services.developer.github.pull_requests import PullRequests
from services.developer.github.repository import GitError, Repository

if TYPE_CHECKING:
    from apps.users.models import CustomUser

__all__ = ['GithubManager', 'RepoUnavailable']

logger = logging.getLogger(__name__)


class RepoUnavailable(Exception):
    """The repository cannot be made ready, and the message says why
    in terms a caller can show someone.

    Which means the message is written here rather than derived from
    whatever failed. Git's own words name the remote, and the remote
    carries the token it was handed; a credential trail names provider
    classes and a project id. Both are logged where logs are read, and
    neither is passed through — a failed build writes this message
    onto a row that setup, the project banner and the settings panel
    all put in front of whoever owns the project."""


class GithubManager:
    #: Git refused and its reason cannot be repeated. Names the two
    #: things that are worth checking before pressing the button
    #: again, which is as specific as we can honestly be.
    COULD_NOT_PREPARE = (
        'We could not get a copy of this repository from GitHub. '
        'Check that it is still there, then try again.'
    )
    #: The clone ran and left something unusable behind. Nothing for
    #: them to check — it is ours, and a second attempt usually
    #: settles it.
    INCOMPLETE_COPY = (
        'We could not get a complete copy of this repository. '
        'Try again in a moment.'
    )

    def __init__(
        self, project: Project, *, user: 'CustomUser | None' = None,
    ) -> None:
        self._project = project
        self._user = user
        self._credentials = CredentialRegistry()
        self._pulls = PullRequests(project)

    # ── the repository on disk ─────────────────────────────────────

    def ensure_repo(self, path: Path) -> str:
        """A checkout at `path`, present and current. Returns its HEAD.

        Where the checkout lives is the caller's decision — this only
        guarantees what is in it."""
        if not self._project.repo_full_name:
            raise RepoUnavailable('Project has no GitHub repo connected.')

        url = self._url()
        repo = Repository(path)

        # Every git failure that reaches here becomes the one exception
        # this method promises. `_cloned` runs `repo.clone` outside its
        # own guard, so a clone that git refuses — a revoked App
        # install, a repository renamed out from under us — used to
        # leave as a bare `GitError`, past every caller written to the
        # docstring above, and past the handler that records a reason
        # on the snapshot.
        try:
            if repo.exists and self._refreshed(repo, url):
                return repo.head_sha()
            return self._cloned(repo, url)
        except RepoUnavailable:
            raise
        except GitError as exc:
            # Logged, not forwarded: git's reason is a stderr tail
            # about a remote URL, which is our business rather than
            # theirs.
            logger.warning(
                'github: git refused the checkout for project=%s — %s',
                self._project.id, exc,
            )
            raise RepoUnavailable(self.COULD_NOT_PREPARE) from exc

    # ── pull requests ──────────────────────────────────────────────

    def pull_request(self, number: int) -> Any:
        return self._pulls.get(number)

    def pull_request_files(self, number: int) -> list[Any]:
        return self._pulls.files(number)

    def anchors(self, number: int) -> dict[str, set[int]]:
        return self._pulls.anchors(number)

    def compare(
        self, base_sha: str, head_sha: str,
    ) -> dict[str, set[int]]:
        return self._pulls.compare(base_sha, head_sha)

    def changes_between(self, base: str, head: str) -> list[Any]:
        return self._pulls.changes_between(base, head)

    def review_comments(self, number: int) -> list[dict[str, Any]]:
        return self._pulls.review_comments(number)

    def issue_comments(self, number: int) -> list[dict[str, Any]]:
        return self._pulls.issue_comments(number)

    def comment(self, number: int, body: str) -> None:
        self._pulls.comment(number, body)

    def post_review(
        self,
        number: int,
        *,
        commit_id: str,
        body: str,
        event: str,
        comments: list[dict],
    ) -> str:
        return self._pulls.post_review(
            number, commit_id=commit_id, body=body,
            event=event, comments=comments,
        )

    def remote_url(self) -> str:
        """The authenticated remote, for a caller that has to push.

        The same URL `ensure_repo` clones from. Public because writing
        happens in a worktree, which shares its parent's config and so
        must be handed the credential per push rather than having one
        written into `origin` behind the project's own checkout.
        """
        return self._url()

    # ── internals ──────────────────────────────────────────────────

    def _url(self) -> str:
        credential = self._resolve()
        logger.info(
            'github: credential source=%s identity=%s user=%s '
            'project=%s repo=%s',
            credential.source.value, credential.identity,
            getattr(self._user, 'pk', None),
            self._project.id, self._project.repo_full_name,
        )
        return credential.authenticated_url(self._project.repo_full_name)

    def _resolve(self) -> RepoCredential:
        """Whose credential, and therefore whose permissions.

        A user means someone asked for this, so their OAuth is tried
        first and the App install sits behind it — the action is
        authorised as them, and one broken install cannot lock a whole
        team out of their own repository. No user means nothing to
        fall back to, so the App install is all there is."""
        purpose = (
            CredentialPurpose.USER_ACTION if self._user is not None
            else CredentialPurpose.BACKGROUND
        )
        try:
            return self._credentials.resolve(
                # `actor` is the registry's word for it, not ours.
                project=self._project, actor=self._user, purpose=purpose,
            )
        except NoCredentialAvailable as exc:
            # The trail to the log, the sentence to the caller. The
            # trail used to go both ways, and ended up as the body of
            # a "that build didn't finish" banner.
            logger.warning(
                'github: no credential for project=%s — %s',
                self._project.id, exc,
            )
            raise RepoUnavailable(exc.user_message) from exc

    def _refreshed(self, repo: Repository, url: str) -> bool:
        """True when the existing checkout is now current.

        False means it could not be salvaged and has been removed: an
        interrupted clone, an unborn HEAD, or a corrupt shallow state
        all leave a directory that fails every command it is given
        from then on. Wiping and re-cloning is the only exit."""
        try:
            repo.refresh(url)
            repo.head_sha()
            return True
        except GitError:
            logger.warning(
                'github: re-cloning unusable checkout for project=%s',
                self._project.id,
            )
            repo.remove()
            return False

    def _cloned(self, repo: Repository, url: str) -> str:
        """Clone, then resolve HEAD — retrying the pair once.

        A clone that lands but leaves no resolvable HEAD is usually a
        partial fetch or a mid-clone kill, and a second attempt
        settles it. An empty repository looks the same and never
        will, so it is separated out and reported as itself."""
        for attempt in (0, 1):
            repo.clone(url)
            try:
                return repo.head_sha()
            except GitError as exc:
                if repo.is_empty():
                    raise RepoUnavailable(
                        'This repository has no commits yet — push at '
                        'least one commit to the default branch first.',
                    ) from exc
                if attempt == 0:
                    logger.warning(
                        'github: fresh clone left no HEAD for repo=%s '
                        '— retrying once', self._project.repo_full_name,
                    )
                    repo.remove()
                    continue
                logger.warning(
                    'github: a second clone of repo=%s still left no '
                    'resolvable HEAD', self._project.repo_full_name,
                )
                raise RepoUnavailable(self.INCOMPLETE_COPY) from exc
        raise RepoUnavailable(self.INCOMPLETE_COPY)
