"""`RunHandoff` — everything the agent gives back.

The seam. One object crosses from the half that writes code to the
half that holds a credential: a patch, and the agent's own account of
what it did. Nothing else, and nothing shared — no tree, no index, no
repository.

Two fields rather than a bare patch because the prose is not
decoration: it becomes the pull request's body, and it is the only
thing a reader gets that explains the diff.

It is a value object so that it can become a wire format without
changing shape. Today the runner returns one in process; when the run
moves into a container of its own this is what gets posted back.
"""

from __future__ import annotations

from dataclasses import dataclass, field

from services.developer.implement.patch import RunPatch

__all__ = ['RunHandoff']


@dataclass(frozen=True)
class RunHandoff:
    patch: RunPatch = field(default_factory=RunPatch)
    #: Past tense, written as a pull request body. Empty when the
    #: agent stopped without summing up, which is survivable: the diff
    #: is the work, and the prose is how it is introduced.
    summary: str = ''
    #: The commit the runner pushed itself, through the git gate. Set,
    #: there is no patch to land: the work is already on the branch.
    pushed_sha: str = ''

    @property
    def wrote_nothing(self) -> bool:
        return not self.pushed_sha and self.patch.is_empty
