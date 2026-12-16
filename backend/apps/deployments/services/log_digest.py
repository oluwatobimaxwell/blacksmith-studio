"""`LogDigest` — a log made short for a teammate to read: narrowed to errors or a search, times cut to the second,
and a line printed again and again, such as a health check, said once with how many times."""

from __future__ import annotations

import re
from dataclasses import dataclass

from apps.previews.services.environments.runtime_log_line import RuntimeLogLine
from utils.plural import plural

__all__ = ['LogDigest']

#: Docker's `web-1  | ` before a line; the ISO time it was printed at comes next.
CONTAINER = re.compile(r'^([\w.-]+)\s+\|\s?')
#: A line that reads as something going wrong: the same words the log viewer marks.
ERROR = re.compile(r'\b(error|exception|traceback|fatal|critical)\b|\berr!', re.IGNORECASE)
#: What changes between two prints of the same line: ports, ids, counts, durations.
NUMBERS = re.compile(r'\d+')


@dataclass(frozen=True)
class LogDigest:
    """`last` lines at most, newest; `errors_only` keeps those that read as going wrong, `search` those holding it."""

    last: int = 300
    errors_only: bool = False
    search: str = ''

    def lines(self, raw: list[str]) -> tuple[list[str], int]:
        """The lines kept, a repeat folded into the first of its run, and how many repeats were folded."""
        wanted = self.search.strip().lower()
        kept = [
            line for line in raw
            if (not self.errors_only or ERROR.search(line)) and (not wanted or wanted in line.lower())
        ]
        folded: list[str] = []
        runs: list[int] = []
        last_key = None
        for line in kept:
            text = self._short(line)
            key = NUMBERS.sub('#', text.split(' ', 1)[-1])
            if key == last_key:
                runs[-1] += 1
                continue
            folded.append(text)
            runs.append(1)
            last_key = key
        repeats = sum(count - 1 for count in runs)
        shown = [text if count == 1 else f'{text}  (×{count})' for text, count in zip(folded, runs)]
        return shown[-self.last:], repeats

    def text(self, raw: list[str]) -> str:
        """The lines kept, with a first line saying how many there were and what was left out."""
        shown, repeats = self.lines(raw)
        if not shown:
            return 'No line matches.' if self.errors_only or self.search else 'It printed nothing.'
        notes = [plural(len(shown), 'line')]
        if repeats:
            notes.append(f"{plural(repeats, 'repeat')} folded")
        if self.errors_only:
            notes.append('errors only')
        if self.search:
            notes.append(f'holding "{self.search}"')
        return f"({', '.join(notes)})\n" + '\n'.join(shown)

    @staticmethod
    def container_of(line: str) -> str:
        """The container that printed a line, `web-1`; empty for a line that does not say."""
        container = CONTAINER.match(line)
        return container.group(1) if container else ''

    @staticmethod
    def _short(line: str) -> str:
        """`HH:MM:SS service | message` from Docker's `service-1  | <ISO time> message`; a line with neither as it is."""
        container = CONTAINER.match(line)
        stamped = RuntimeLogLine.parse(line[container.end():] if container else line)
        who = f'{container.group(1).rsplit("-", 1)[0]} | ' if container else ''
        when = f'{stamped.at[11:19]} ' if stamped.at else ''
        return f'{when}{who}{stamped.text}'
