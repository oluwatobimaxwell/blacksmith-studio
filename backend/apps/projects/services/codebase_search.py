"""`CodebaseSearch` — text searched for across a clone at one ref, for a browser.

`git grep` against the ref rather than `grep` over the working tree: the
clone is checked out at the default branch, and a ticket's work is on its
own branch, which git can search without checking it out. Read-only, so
it runs where `/workspace` is mounted read-only.
"""

from __future__ import annotations

import logging
import re
import subprocess
from dataclasses import dataclass, field

from apps.projects.services.codebase_file_service import CodebaseFileService, CodebaseReadError
from apps.projects.services.codebase_revision import CodebaseRevision

logger = logging.getLogger(__name__)

__all__ = ['CodebaseSearch', 'FileMatches', 'LineMatch', 'SearchResults']

#: Lines in all; past this the page says there are more.
MAX_MATCHES = 400
#: Lines from one file, so a file that matches everywhere cannot fill the page.
MAX_PER_FILE = 25
#: A matched line, cut to what reads on one row of the panel.
MAX_LINE_CHARS = 300
MIN_QUERY_CHARS = 2
MAX_QUERY_CHARS = 200

_LINE = re.compile(r'^(?P<path>.+?):(?P<line>\d+):(?P<text>.*)$')


@dataclass(frozen=True)
class LineMatch:
    line: int
    text: str


@dataclass(frozen=True)
class FileMatches:
    path: str
    matches: list[LineMatch] = field(default_factory=list)
    #: The file had more matching lines than are listed.
    truncated: bool = False


@dataclass(frozen=True)
class SearchResults:
    query: str
    files: list[FileMatches] = field(default_factory=list)
    total: int = 0
    #: There were more matching lines than `MAX_MATCHES`.
    truncated: bool = False


class CodebaseSearch(CodebaseRevision):
    def search(self, ref: str, query: str, *, match_case: bool = False, regex: bool = False) -> SearchResults:
        """The lines at `ref` holding `query`, by file, in the folders a person browses. As written, or as a regular
        expression in Perl's syntax, which is the one developers write; any case, or as typed."""
        query = query.strip()
        if not MIN_QUERY_CHARS <= len(query) <= MAX_QUERY_CHARS:
            raise CodebaseReadError('bad_query', f'Search for {MIN_QUERY_CHARS} to {MAX_QUERY_CHARS} characters.')
        args = ['grep', '-n', '-I', '--no-color', '--full-name', '-P' if regex else '-F']
        if not match_case:
            args.append('-i')
        try:
            result = self._git(*args, '-e', query, ref, '--', '.', *self._excluded())
        except subprocess.TimeoutExpired:
            raise CodebaseReadError('timeout', 'That search took too long. Try something more specific.') from None
        # `git grep` answers 1 for no matches, which is an answer, not a failure.
        if result.returncode not in (0, 1):
            stderr = result.stderr.decode('utf-8', errors='replace')
            logger.warning('codebase search: git grep failed in %s — %s', self._clone, stderr[:300])
            if regex:
                raise CodebaseReadError('bad_pattern', 'That is not a regular expression the search understands.')
            raise CodebaseReadError('read_error', 'The code could not be searched. Try again in a moment.')
        return self._results(query, ref, result.stdout.decode('utf-8', errors='replace'))

    def search_over(
        self, ref: str, query: str, files: dict[str, bytes | None], *, match_case: bool = False, regex: bool = False,
    ) -> SearchResults:
        """As `search`, with the files in `files` as given rather than as they are at `ref`: their own matches first,
        then the rest. A file given as None is not there, and finds nothing."""
        found = self.search(ref, query, match_case=match_case, regex=regex)
        pattern = self._pattern(query.strip(), match_case=match_case, regex=regex)
        own = [match for path, data in files.items() if (match := self._in_bytes(pattern, path, data))]
        listed = [*own, *(each for each in found.files if each.path not in files)]
        total = sum(len(each.matches) for each in listed)
        return SearchResults(query=found.query, files=listed, total=min(total, MAX_MATCHES), truncated=found.truncated or total > MAX_MATCHES)

    @staticmethod
    def _pattern(query: str, *, match_case: bool, regex: bool) -> re.Pattern[str]:
        try:
            return re.compile(query if regex else re.escape(query), 0 if match_case else re.IGNORECASE)
        except re.error:
            raise CodebaseReadError('bad_pattern', 'That is not a regular expression the search understands.') from None

    @staticmethod
    def _in_bytes(pattern: re.Pattern[str], path: str, data: bytes | None) -> FileMatches | None:
        """One file's matching lines, by the same rules as `git grep` here: text only, in the folders shown."""
        if data is None or b'\x00' in data[:8000] or CodebaseFileService.hides(tuple(path.split('/')), is_dir=False):
            return None
        hits = [(number, line) for number, line in enumerate(data.decode('utf-8', errors='replace').splitlines(), 1) if pattern.search(line)]
        if not hits:
            return None
        lines = [LineMatch(line=number, text=line[:MAX_LINE_CHARS]) for number, line in hits[:MAX_PER_FILE]]
        return FileMatches(path=path, matches=lines, truncated=len(hits) > MAX_PER_FILE)

    @staticmethod
    def _results(query: str, ref: str, output: str) -> SearchResults:
        """`git grep`'s `<ref>:<path>:<line>:<text>` lines, by file in the order git found them."""
        by_path: dict[str, list[LineMatch]] = {}
        cut: set[str] = set()
        total = 0
        for raw in output.splitlines():
            found = _LINE.match(raw.removeprefix(f'{ref}:'))
            if not found:
                continue
            total += 1
            path = found['path']
            lines = by_path.setdefault(path, [])
            if total > MAX_MATCHES:
                break
            if len(lines) >= MAX_PER_FILE:
                cut.add(path)
                continue
            lines.append(LineMatch(line=int(found['line']), text=found['text'][:MAX_LINE_CHARS]))
        files = [FileMatches(path=path, matches=lines, truncated=path in cut) for path, lines in by_path.items() if lines]
        return SearchResults(query=query, files=files, total=min(total, MAX_MATCHES), truncated=total > MAX_MATCHES)

    @staticmethod
    def _excluded() -> list[str]:
        """Pathspecs leaving out the folders the explorer hides, wherever they sit."""
        return [f':(exclude,glob)**/{name}/**' for name in sorted(CodebaseFileService.hidden_dirs())]
