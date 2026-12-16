"""`PullRequests` — pull request reads, and publishing a review.

Sits over `clients/github/GithubClient`, which is the raw HTTP layer;
this adds the project, and the things a review needs that the API does
not answer directly — which lines may carry an inline comment, which
lines one push moved, and what to do when GitHub refuses a verdict on
a change we opened ourselves.
"""

from __future__ import annotations

import logging
from typing import Any

from apps.projects.models import Project
from clients.github import (
    GithubClient,
    GithubPullRequest,
    GithubPullRequestFile,
    GithubValidationError,
)

from services.developer.github.anchors import Anchors

__all__ = ['PullRequests']

logger = logging.getLogger(__name__)

#: Verdicts GitHub will refuse on a pull request opened by the same
#: identity that is reviewing it. `COMMENT` is always allowed.
VERDICT_EVENTS = frozenset({'REQUEST_CHANGES', 'APPROVE'})

#: How that refusal reads. Matched on text because the API returns a
#: generic 422 and only the message distinguishes it from a real
#: validation failure, which must still raise.
SELF_REVIEW_MARKERS = (
    'request changes on your own',
    'cannot request changes on your own',
    'can not request changes on your own',
    'approve your own',
    'cannot approve your own',
    'can not approve your own',
)


class PullRequests:
    def __init__(
        self,
        project: Project,
        *,
        client: GithubClient | None = None,
        anchors: Anchors | None = None,
    ) -> None:
        self._project = project
        self._client = client
        self._anchors = anchors or Anchors()

    def get(self, number: int) -> GithubPullRequest:
        return self._api.get_pull_request(self._repo, number)

    def files(self, number: int) -> list[GithubPullRequestFile]:
        return self._api.list_pull_request_files(self._repo, number)

    def anchors(self, number: int) -> dict[str, set[int]]:
        """Which new-side lines of each changed file may carry an
        inline comment. GitHub rejects a review outright if one
        comment names a line outside the diff, so a single bad number
        would cost the whole review."""
        return self._anchors.of(self.files(number))

    def compare(
        self, base_sha: str, head_sha: str,
    ) -> dict[str, set[int]]:
        """Which lines moved between two commits, in the same shape
        `anchors` returns.

        Same parser, stricter cut. `anchors` answers where a comment
        may sit, and GitHub takes one on unchanged context; this
        answers what a push wrote, and an untouched context line would
        count code nobody changed."""
        return self._anchors.changed(
            self._api.compare_commits(self._repo, base_sha, head_sha),
        )

    def changes_between(self, base: str, head: str) -> list[GithubPullRequestFile]:
        """The files `head` changed since it left `base`, each with its patch.
        Branch names work as well as shas."""
        return self._api.compare_commits(self._repo, base, head)

    def review_comments(self, number: int) -> list[dict[str, Any]]:
        """The inline comments on the change — our findings from
        earlier rounds, and everything threaded under them."""
        return self._api.list_review_comments(self._repo, number)

    def issue_comments(self, number: int) -> list[dict[str, Any]]:
        """The pull request's own conversation. A different surface
        from `review_comments`: those hang off a line, these off the
        change as a whole."""
        return self._api.list_issue_comments(self._repo, number)

    def comment(self, number: int, body: str) -> None:
        """Say something on the thread."""
        self._api.create_issue_comment(self._repo, number, body)

    def post_review(
        self,
        number: int,
        *,
        commit_id: str,
        body: str,
        event: str,
        comments: list[dict],
    ) -> str:
        """Post the review; return the event it actually went out as.

        A verdict is retried as a plain comment when GitHub refuses it
        for being our own pull request — which happens whenever the
        App identity opened it on the apprentice's behalf. The body
        and every inline comment still land, so the feedback is
        unaffected; only the verdict GitHub records differs. Ours is
        stored separately and remains the source of truth."""
        try:
            self._create(number, commit_id, body, event, comments)
            return event
        except GithubValidationError as exc:
            if event not in VERDICT_EVENTS or not self._is_self_review(exc):
                raise
            logger.info(
                'github: self-review block (%s) on %s#%s — posting as '
                'COMMENT', event, self._repo, number,
            )
            self._create(number, commit_id, body, 'COMMENT', comments)
            return 'COMMENT'

    # ── pure ───────────────────────────────────────────────────────

    @staticmethod
    def _is_self_review(exc: GithubValidationError) -> bool:
        message = str(exc).lower()
        return any(marker in message for marker in SELF_REVIEW_MARKERS)

    # ── internals ──────────────────────────────────────────────────

    @property
    def _repo(self) -> str:
        return self._project.repo_full_name

    @property
    def _api(self) -> GithubClient:
        """Built on first use, not in `__init__` — constructing it
        mints an installation token, and a caller that only wants
        anchors from files it already holds should not pay for one."""
        if self._client is None:
            self._client = GithubClient.for_installation(
                self._project.github_installation_id,
            )
        return self._client

    def _create(
        self,
        number: int,
        commit_id: str,
        body: str,
        event: str,
        comments: list[dict],
    ) -> Any:
        return self._api.create_review(
            self._repo, number, commit_id=commit_id,
            body=body, event=event, comments=comments,
        )
