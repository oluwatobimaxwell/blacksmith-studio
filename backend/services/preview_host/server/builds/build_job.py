"""One release's build: what to build, and the log as it prints."""
from __future__ import annotations

from collections import deque
from dataclasses import dataclass, field

from services.preview_host.server.config import config
from services.preview_host.server.builds.build_state import BuildState

__all__ = ['BuildJob']


@dataclass
class BuildJob:
    ref: str
    release: str
    source_url: str
    files: dict[str, str]
    dockerfile: str
    targets: list[str]
    build_args: dict[str, str]
    #: How each target reads in the log people follow.
    target_labels: dict[str, str] = field(default_factory=dict)
    #: What the release's app containers will hold once it runs.
    memory_mb: int = 0
    state: str = BuildState.RUNNING
    error: str = ''
    images: dict[str, str] = field(default_factory=dict)
    lines: deque = field(default_factory=lambda: deque(maxlen=config.build_log_lines))
    written: int = 0
    finished_at: float = 0.0

    def write(self, line: str) -> None:
        text = line.rstrip()
        if text:
            self.lines.append(text)
            self.written += 1

    def since(self, offset: int) -> tuple[list[str], int]:
        dropped = self.written - len(self.lines)
        start = max(0, offset - dropped)
        return list(self.lines)[start:], self.written

    def describe(self, offset: int) -> dict:
        lines, cursor = self.since(offset)
        return {
            'state': self.state, 'error': self.error, 'images': self.images,
            'lines': lines, 'cursor': cursor,
        }
