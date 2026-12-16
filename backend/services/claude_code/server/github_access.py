"""`GithubAccess` — the repository the session's `gh` acts on, sent with the run whenever the project has one.
No token comes with it: `gh` (`bin/gh`) asks the backend for a fresh one on every run.
"""
from __future__ import annotations

import re
from typing import Any

__all__ = ['GithubAccess']

_REPO = re.compile(r'^[A-Za-z0-9_.-]+/[A-Za-z0-9_.-]+$')


class GithubAccess:
    __slots__ = ('repo',)

    def __init__(self, *, repo: str) -> None:
        self.repo = repo

    @classmethod
    def parse(cls, raw: Any) -> 'GithubAccess | None':
        """From a run's body, or None when it is not one."""
        if not isinstance(raw, dict):
            return None
        repo = raw.get('repo')
        if not isinstance(repo, str) or not _REPO.match(repo):
            return None
        return cls(repo=repo)

    def env(self) -> dict[str, str]:
        """`gh` aimed at the ticket's repository (the sandbox's remote is the
        git gate, which `gh` cannot read), and never stopping to ask."""
        return {
            'GH_REPO': self.repo,
            'GH_PROMPT_DISABLED': '1',
            'GH_NO_UPDATE_NOTIFIER': '1',
        }
