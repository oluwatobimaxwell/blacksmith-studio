"""`Publisher` — findings, shaped into what GitHub will accept.

Pure. It is handed the findings and the anchor map and returns a
payload; posting it is `GithubManager`'s job.

The split it performs is the reason the anchor map exists. GitHub
rejects an entire review if one inline comment names a line outside
the diff, so a finding that cannot be anchored is moved into the
summary rather than risked — it is still delivered, just not in the
margin. A finding that names a line just outside the diff is snapped
to the nearest line the diff shows first, because a comment a few
lines from its subject still reads in the margin and a summary bullet
does not.

The verdict is the other half. A review ends by either asking for
changes or approving, and nothing in between: `COMMENT` reads as
"looked at it, no opinion", which is the one thing a review is never.
"""

from __future__ import annotations

from dataclasses import dataclass, field

from services.developer.review.findings import Finding, FindingsResponse

__all__ = ['Review', 'Publisher']

APPROVE = 'APPROVE'
REQUEST_CHANGES = 'REQUEST_CHANGES'
#: Not something this chooses. GitHub refuses a verdict on a pull
#: request our own App opened, and `PullRequests.post_review`
#: downgrades to this so the feedback still lands.
COMMENT = 'COMMENT'

FALLBACK_SUMMARY = 'Nothing to add.'

#: How far a comment may drift from the line the finding names.
#: Within this it still sits beside its subject; farther and it lands
#: on code that has nothing to do with it, which the summary delivers
#: more honestly.
SNAP_RANGE = 10


@dataclass(frozen=True, slots=True)
class Review:
    """What `create_review` wants, plus the split for the record."""

    body: str
    event: str
    comments: list[dict] = field(default_factory=list)
    inline_count: int = 0
    summary_count: int = 0


class Publisher:
    def __init__(
        self,
        findings: FindingsResponse,
        anchors: dict[str, set[int]],
    ) -> None:
        self._summary = findings.summary.strip() or FALLBACK_SUMMARY
        self._inline, self._orphaned = self._split(
            findings.findings, anchors,
        )

    def build(self) -> Review:
        return Review(
            body=self._body(),
            event=self._event(),
            comments=[
                self.comment(f, anchor) for f, anchor in self._inline
            ],
            inline_count=len(self._inline),
            summary_count=len(self._orphaned),
        )

    # ── pure ───────────────────────────────────────────────────────

    @staticmethod
    def _split(
        findings: list[Finding], anchors: dict[str, set[int]],
    ) -> tuple[list[tuple[Finding, int]], list[Finding]]:
        """Findings paired with the line their comment can sit on, and
        findings that have none.

        A file missing from the anchor map is one GitHub gave no patch
        for — binary, or too large to inline — so nothing in it can
        carry a comment."""
        inline, orphaned = [], []
        for finding in findings:
            anchor = Publisher._anchor(
                finding, anchors.get(finding.file, set()),
            )
            if anchor is None:
                orphaned.append(finding)
            else:
                inline.append((finding, anchor))
        return inline, orphaned

    @staticmethod
    def _anchor(finding: Finding, anchorable: set[int]) -> int | None:
        """The finding's own line when the diff shows it, else the
        nearest shown line within `SNAP_RANGE`, else nothing."""
        if finding.line in anchorable:
            return finding.line
        nearest = min(
            anchorable,
            key=lambda n: abs(n - finding.line),
            default=None,
        )
        if nearest is None or abs(nearest - finding.line) > SNAP_RANGE:
            return None
        return nearest

    @staticmethod
    def comment(finding: Finding, anchor: int) -> dict:
        """One inline comment, on `anchor`. `RIGHT` is the new side of
        the diff — the side every anchorable line exists on. A snapped
        comment opens by naming the line it is really about, so the
        drift reads as placement rather than error."""
        body = Publisher.render(finding)
        if anchor != finding.line:
            body = (
                f'_Refers to line {finding.line}, just outside the '
                f'diff._\n\n{body}'
            )
        return {
            'path': finding.file,
            'line': anchor,
            'side': 'RIGHT',
            'body': body,
        }

    @staticmethod
    def render(finding: Finding) -> str:
        parts = [
            f'**[{finding.severity.label}] {finding.summary}**',
            '',
            finding.failure_scenario,
        ]
        if finding.things_to_learn:
            # Unlabelled, and last. It is a paragraph in someone's
            # voice explaining why this is wrong, and a bold heading
            # over it would turn that back into a form field.
            parts += ['', finding.things_to_learn]
        return '\n'.join(parts)

    def _event(self) -> str:
        """Ask for changes, or approve. There is no third answer.

        Severity decides how loud a finding is, not whether it counts:
        `min_severity` has already dropped anything not worth posting,
        so everything that reaches here is something the author should
        act on before this merges. It also keeps GitHub agreeing with
        the verdict we record — the done gate already refuses to close
        a task on any finding, and a pull request marked `COMMENT`
        while the task says "changes requested" is one of them lying.
        """
        if self._inline or self._orphaned:
            return REQUEST_CHANGES
        return APPROVE

    def _body(self) -> str:
        if not self._orphaned:
            return self._summary
        return '\n'.join([
            self._summary,
            '',
            '---',
            '',
            'These could not be placed on a line in the diff:',
            '',
            *(f'- `{f.file}:{f.line}` — {self.render(f)}\n'
              for f in self._orphaned),
        ])
