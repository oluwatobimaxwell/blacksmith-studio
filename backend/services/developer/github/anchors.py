"""`Anchors` — which lines of a change may carry an inline comment.

GitHub rejects a whole review if one comment names a line outside the
diff, so a single wrong number costs every finding in it. This maps
each changed file to the new-side line numbers that are safe to
anchor on, and the publisher drops anything else to the summary.

Two cuts of the same parse, because two callers ask different
questions. A comment may sit on any line the diff shows on the new
side — added or unchanged context — so `of` includes both. The
incremental filter asks which lines a push actually moved, and an
untouched context line would count code nobody changed, so `changed`
keeps only what was written.

`unidiff` does the parsing. Pure throughout — it is handed the files
the caller already fetched and returns a mapping.
"""

from __future__ import annotations

import logging
from typing import Iterable

from unidiff import PatchSet
from unidiff.errors import UnidiffParseError

from clients.github import GithubPullRequestFile

__all__ = ['Anchors']

logger = logging.getLogger(__name__)

#: `PatchSet.from_string` wants unified-diff file headers, and GitHub
#: returns each file's patch as bare hunks. The names in the stub are
#: never read — only the hunk line numbers are.
_STUB_HEADER = '--- a/_\n+++ b/_\n'


class Anchors:
    def of(
        self, files: Iterable[GithubPullRequestFile],
    ) -> dict[str, set[int]]:
        return {
            entry.path: self.lines(entry.patch)
            for entry in files
        }

    def changed(
        self, files: Iterable[GithubPullRequestFile],
    ) -> dict[str, set[int]]:
        return {
            entry.path: self.added(entry.patch)
            for entry in files
        }

    @staticmethod
    def lines(patch: str | None) -> set[int]:
        """New-side line numbers a comment may anchor to — every line
        the diff shows on the new side. GitHub takes a comment on an
        unchanged context line as readily as on an added one; only a
        removed line has no new side to point at."""
        return Anchors._new_side(patch, context=True)

    @staticmethod
    def added(patch: str | None) -> set[int]:
        """Only the lines the change wrote. The stricter cut `changed`
        is made of, kept separate because "may carry a comment" and
        "was moved by this push" stopped being the same question."""
        return Anchors._new_side(patch, context=False)

    @staticmethod
    def _new_side(patch: str | None, *, context: bool) -> set[int]:
        if not patch:
            return set()
        try:
            parsed = PatchSet.from_string(_STUB_HEADER + patch)
        except UnidiffParseError:
            # No anchors rather than no review. A patch we cannot read
            # sends that file's findings to the summary, where they
            # are still delivered; letting this propagate would lose
            # every finding in the review over one bad hunk header.
            logger.warning('anchors: unparseable patch, skipping file')
            return set()
        if not parsed:
            return set()
        return {
            line.target_line_no
            for hunk in parsed[0]
            for line in hunk
            if (line.is_added or (context and line.is_context))
            and line.target_line_no is not None
        }
