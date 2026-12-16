"""`IncrementalFilter` — drop findings about code this push did not
touch.

The instructions already tell the agent that settled code stays
settled: a line reviewed once and let through is not reopened on a
later pass. This is the mechanical half of that rule, because the
instruction alone does not hold — a second read of the cumulative
diff will surface fresh opinions about code nobody has changed since
the first, and an apprentice who fixed what they were asked to fix
should not be handed a new list for their trouble.

Fails open. When the compare cannot be read — a force-push, a sha
GitHub no longer has — every finding passes through. Losing a real
concern to a compare hiccup is expensive; letting a stale nit through
costs one line of noise.
"""

from __future__ import annotations

import logging

from services.developer.review.findings import Finding

__all__ = ['IncrementalFilter']

logger = logging.getLogger(__name__)


class IncrementalFilter:
    def __init__(self, github) -> None:
        self._github = github

    def apply(
        self, findings: list[Finding], *, prior_sha: str, head_sha: str,
    ) -> list[Finding]:
        """Keep the findings anchored on lines that moved between the
        two commits. A first pass has no prior sha and is handed back
        untouched."""
        if not prior_sha or not head_sha or prior_sha == head_sha:
            return list(findings)

        touched = self.touched(prior_sha, head_sha)
        if touched is None:
            return list(findings)

        kept = self.settled_removed(findings, touched)
        if len(kept) != len(findings):
            logger.info(
                'review: dropped %s finding(s) anchored outside %s..%s',
                len(findings) - len(kept), prior_sha[:7], head_sha[:7],
            )
        return kept

    # ── pure ───────────────────────────────────────────────────────

    @staticmethod
    def settled_removed(
        findings: list[Finding], touched: dict[str, set[int]],
    ) -> list[Finding]:
        return [
            f for f in findings
            if f.line in (touched.get(f.file) or set())
        ]

    # ── internals ──────────────────────────────────────────────────

    def touched(
        self, prior_sha: str, head_sha: str,
    ) -> dict[str, set[int]] | None:
        """Which lines this push moved, or `None` when we could not
        find out — the signal to keep everything.

        Public because two readings depend on it and they have to
        agree: which new findings are stale, and which old ones were
        never acted on. Fetching it twice would let one compare
        succeed and the other fail.
        """
        try:
            return self._github.compare(prior_sha, head_sha)
        except Exception:
            logger.warning(
                'review: compare %s..%s failed — keeping every finding',
                prior_sha[:7], head_sha[:7], exc_info=True,
            )
            return None
