"""`GithubAccess` — the repository a session's `gh` acts on, sent whenever the project has one. The token is never
sent: `gh` asks the backend for a fresh one on every run."""

from __future__ import annotations

from dataclasses import dataclass
from typing import Any

__all__ = ['GithubAccess']


@dataclass(frozen=True)
class GithubAccess:
    #: `owner/name`: the remote in the sandbox is the git gate, so `gh` is told the repository.
    repo: str

    def as_body(self) -> dict[str, Any]:
        return {'repo': self.repo}
