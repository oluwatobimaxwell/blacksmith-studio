"""`RunTarget` — where a run that pushes for itself is headed."""

from __future__ import annotations

from dataclasses import dataclass

__all__ = ['RunTarget']


@dataclass(frozen=True)
class RunTarget:
    """The branch, for a runner that clones, continues and pushes on its
    own: a sandbox, through the git gate. No trees on this side, so
    nothing here for a late cleanup to remove from under a live run.

    Shaped like `RunWorkspace` where `Implementer` reads either.
    """

    branch: str
    #: The branch has been pushed before, so a run that cannot fetch it
    #: must stop rather than start over.
    must_continue: bool = False
    continued: bool = False

    def discard(self) -> None:
        """Nothing to remove: the work lives in the container."""
