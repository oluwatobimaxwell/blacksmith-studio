"""`ReviewBudget` — how many steps a review is given, by the size of its pull request."""
from __future__ import annotations

from pathlib import PurePosixPath
from typing import Iterable

from clients.github.dtos import GithubPullRequestFile

__all__ = ['ReviewBudget']


class ReviewBudget:
    """A review of a few files reads in about twenty steps, and the sidecar's own budget covers that. A larger one
    reads more files, so it is given more steps for each file past the first few. The sidecar caps what is asked at its
    ceiling for a reading run (`READ_TURNS_CEILING`). Lockfiles and files GitHub shows no diff for are not counted: nobody reads them line by line."""

    #: What the sidecar gives a reading run of its own accord.
    BASE = 32
    #: Files a review reads within `BASE`.
    COVERED_FILES = 8
    PER_FILE = 3
    UNREAD = frozenset({
        'package-lock.json', 'yarn.lock', 'pnpm-lock.yaml', 'bun.lockb', 'poetry.lock', 'Pipfile.lock', 'uv.lock',
        'Cargo.lock', 'go.sum', 'composer.lock', 'Gemfile.lock',
    })

    @classmethod
    def turns(cls, files: Iterable[GithubPullRequestFile]) -> int:
        read = sum(1 for file in files if file.patch and PurePosixPath(file.path).name not in cls.UNREAD)
        return cls.BASE + cls.PER_FILE * max(0, read - cls.COVERED_FILES)
