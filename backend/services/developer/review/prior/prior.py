"""What the last round said, and what the apprentice said back.

Value objects only — no IO, no Django. `PriorReviewFetcher` reads them
off GitHub and `PriorReviewComposer` merges in what the database
holds; this file is only the shape and how it renders into a prompt.

The replies are the reason any of this exists. A finding the
apprentice argued down should not come back unchanged next round, and
a finding they answered without fixing should come back stated
plainly rather than quietly dropped. Neither is possible unless the
next pass can see the conversation.
"""

from __future__ import annotations

from dataclasses import dataclass, field

__all__ = ['PriorReplyLine', 'PriorFinding', 'PriorReview']


@dataclass(frozen=True, slots=True)
class PriorReplyLine:
    author: str
    body: str


@dataclass(frozen=True, slots=True)
class PriorFinding:
    """One finding from an earlier round with every reply under it,
    oldest first. `commit_sha` is what it was anchored on — the next
    pass needs it to judge whether the finding could still apply."""

    path: str
    line: int | None
    body: str
    commit_sha: str
    replies: tuple[PriorReplyLine, ...] = field(default_factory=tuple)

    @property
    def location(self) -> str:
        where = self.path or '(no path)'
        return f'{where}:{self.line}' if self.line is not None else where


@dataclass(frozen=True, slots=True)
class PriorReview:
    findings: tuple[PriorFinding, ...] = ()
    prior_summary: str = ''
    summary_only_findings: tuple[PriorFinding, ...] = ()

    @property
    def is_empty(self) -> bool:
        return not (
            self.findings or self.summary_only_findings or self.prior_summary
        )

    def render(self) -> str:
        """The block that goes into the next review's prompt.

        Data first, with only enough framing to say what it is. How to
        weigh it belongs in the instructions, and saying it twice
        invites the agent to treat the older statement as the real
        one."""
        return '\n'.join(self._lines())

    # ── pure ───────────────────────────────────────────────────────

    def _lines(self) -> list[str]:
        lines = [
            '## What you said last time',
            '',
            'You have reviewed this pull request before. Findings the '
            'change has since addressed are settled — do not refile '
            'them. Where the author argued back and convinced you, '
            'let it go. Where they replied without fixing it, say it '
            'again plainly rather than dropping it.',
        ]
        if self.prior_summary:
            lines += ['', 'Your summary was:', f'> {self.prior_summary}']
        if self.findings:
            lines += ['', 'Findings you left on a line:']
            lines += self._findings_block(self.findings, replies=True)
        if self.summary_only_findings:
            lines += [
                '',
                'Findings you could not anchor, so they went in the '
                'review body — nobody could reply to these:',
            ]
            lines += self._findings_block(
                self.summary_only_findings, replies=False,
            )
        return lines

    @staticmethod
    def _findings_block(
        findings: tuple[PriorFinding, ...], *, replies: bool,
    ) -> list[str]:
        lines: list[str] = []
        for index, finding in enumerate(findings, start=1):
            sha = finding.commit_sha[:7] if finding.commit_sha else '?'
            lines += [
                '',
                f'{index}. {finding.location} (commit {sha})',
                f'   [you] {finding.body.strip()}',
            ]
            if not replies:
                continue
            lines += [
                f'   [{reply.author}] {reply.body.strip()}'
                for reply in finding.replies
            ]
        return lines
