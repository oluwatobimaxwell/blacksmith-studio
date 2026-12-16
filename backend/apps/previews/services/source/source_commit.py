from __future__ import annotations

from dataclasses import dataclass

__all__ = ['SourceCommit']


@dataclass(frozen=True)
class SourceCommit:
    """A commit a release is built from, as the deployments list shows it."""

    sha: str
    branch: str = ''
    message: str = ''
    author: str = ''

    @property
    def title(self) -> str:
        """The first line of the message: what a commit is called."""
        return self.message.strip().splitlines()[0][:255] if self.message.strip() else ''
