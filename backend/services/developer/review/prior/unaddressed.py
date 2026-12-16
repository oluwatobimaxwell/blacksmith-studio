"""`Unaddressed` — findings the last round left, that this push did
not touch.

Not the same question as whether they were *fixed*. A line nobody
edited is a finding nobody acted on, which is the thing worth
noticing: the apprentice read the notes, pushed, and asked for another
read without going near what was pointed at.

Conservative on purpose, in the direction that matters. A finding on a
line the push did change counts as addressed even if the change was
wrong — judging that is the next review's job, not this one's. Only
provable non-action is reported, because this feeds somebody's record.

Findings they argued with are excluded outright. The review already
honours pushback — "where they convinced you, let it go" — and a
finding left standing because the apprentice made a case for it is
good engineering. Marking it would punish the exact behaviour the
review is trying to teach.

Pure. The line map comes from the same compare the incremental filter
uses, so both agree about what this push touched.
"""

from __future__ import annotations

from services.developer.review.prior.prior import PriorFinding

__all__ = ['Unaddressed']


class Unaddressed:
    @staticmethod
    def among(
        findings: tuple[PriorFinding, ...] | list[PriorFinding],
        touched: dict[str, set[int]],
    ) -> list[PriorFinding]:
        """The ones on lines this push did not change, and that nobody
        replied to."""
        return [
            finding for finding in findings or ()
            if not finding.replies
            and finding.line is not None
            and finding.line not in (touched.get(finding.path) or set())
        ]
