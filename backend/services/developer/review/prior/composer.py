"""`PriorReviewComposer` — the two halves of last round, merged.

Neither store holds the whole picture:

  * **GitHub** has the inline comments and every reply threaded under
    them. Authoritative for the conversation — what was argued, what
    was conceded.
  * **The round** has the full findings payload, including the ones
    that could not be anchored to a line and went into the review
    body instead. Those are invisible to GitHub's inline-comment
    endpoint and would otherwise read as never having been said, so
    the next pass raises them again and the apprentice is told the
    same thing twice.

`None` when both are empty, so the prompt can skip the block.
"""

from __future__ import annotations

from services.developer.review.prior.fetcher import PriorReviewFetcher
from services.developer.review.prior.prior import PriorFinding, PriorReview

__all__ = ['PriorReviewComposer']


class PriorReviewComposer:
    def __init__(self, github, *, bot_login: str) -> None:
        self._fetcher = PriorReviewFetcher(github, bot_login=bot_login)

    def compose(
        self, *, pr_number: int, prior_round,
    ) -> PriorReview | None:
        on_github = self._fetcher.fetch(pr_number)
        if prior_round is None:
            return on_github

        inline = on_github.findings if on_github else ()
        merged = PriorReview(
            findings=inline,
            prior_summary=(prior_round.summary_text or '').strip(),
            summary_only_findings=self.summary_only(prior_round, inline),
        )
        return None if merged.is_empty else merged

    # ── pure ───────────────────────────────────────────────────────

    @classmethod
    def summary_only(
        cls, prior_round, inline: tuple[PriorFinding, ...],
    ) -> tuple[PriorFinding, ...]:
        """The round's findings that never made it onto a line.

        Matched against the inline set by place rather than by text —
        the body stored on the round is the raw finding, and what went
        to GitHub was that finding rendered, so the strings never
        compare equal."""
        placed = {(f.path, f.line) for f in inline}
        return tuple(
            PriorFinding(
                path=cls._path(raw),
                line=cls._line(raw.get('line')),
                body=str(raw.get('summary') or raw.get('body') or ''),
                commit_sha=prior_round.commit_sha,
            )
            for raw in (prior_round.findings or [])
            if (cls._path(raw), cls._line(raw.get('line'))) not in placed
        )

    @staticmethod
    def _path(raw: dict) -> str:
        return str(raw.get('file') or raw.get('path') or '')

    @staticmethod
    def _line(value) -> int | None:
        try:
            return None if value is None else int(value)
        except (TypeError, ValueError):
            return None
