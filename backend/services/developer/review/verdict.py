"""`Verdict` — what a round's outcome is called on our side.

Deliberately not the same thing as the GitHub event the `Publisher`
chooses, and the two are allowed to disagree. GitHub refuses to let
the App approve a pull request the App itself opened, so a clean read
can land there as a plain comment; the verdict recorded here does not
move, because it is what the done gate and the apprentice's task page
read.

The third word is the one that matters most. A pass that never got to
read the code is not the same as a pass that read it and found
nothing, and collapsing them would let a failed review look like an
approval — the exact way a broken reviewer waves a change through.
"""

from __future__ import annotations

from apps.github.models import ReviewResult

from services.developer.review.findings import Finding

__all__ = ['Verdict']


class Verdict:
    #: The pass never happened — the agent returned nothing, or the
    #: pull request could not be read. Blocks the done gate.
    UNREAD = ReviewResult.INCOMPLETE

    @staticmethod
    def of(findings: list[Finding]) -> str:
        """The verdict for a pass that actually read the change."""
        if findings:
            return ReviewResult.CHANGES_REQUESTED
        return ReviewResult.APPROVED
