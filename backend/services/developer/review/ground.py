"""`ReviewGround` — where a review reads from.

A review needs two things together: an agent, and a tree standing at
the ref under review. Where those come from is the thing that changes.
Today it is a worktree beside the project's checkout and the shared
sidecar; the intention is a container of its own holding one clone and
nothing else.

One method, and its shape is the contract: hand back both, for the
length of a block, and clean up after. `CodeReviewer` is written
against that and never learns which it got.

`WorktreeGround` is the arrangement that shipped. It keeps the
fallback honest: reading from the base when a tree cannot be made is a
real outcome the prompt is told about, rather than a failure.
"""

from __future__ import annotations

import logging
from abc import ABC, abstractmethod
from contextlib import contextmanager
from pathlib import Path
from typing import Iterator, NamedTuple

from services.developer.claude_code.client import ClaudeCode
from services.developer.github.worktree import Worktrees

__all__ = ['ReviewGround', 'ReviewStand', 'WorktreeGround']

logger = logging.getLogger(__name__)


class ReviewStand(NamedTuple):
    """What a review reads with."""

    agent: ClaudeCode
    cwd: Path
    #: Whether `cwd` really is the ref that was asked for. False means
    #: the base is being read instead, which the prompt is told rather
    #: than left to assume — findings about code the change never
    #: touched are worse than a review that says what it could not
    #: see.
    at_ref: bool


class ReviewGround(ABC):
    #: Whether standing up reads the project's checkout.
    #:
    #: This is what decides how long the checkout lock is held. A
    #: worktree is cut from the checkout and needs it to hold still
    #: for the whole read; a container holds a clone of its own and
    #: stops caring the moment it has one. Asked of the ground rather
    #: than of a setting, because it is a fact about the ground.
    needs_checkout: bool = True

    @abstractmethod
    @contextmanager
    def at(self, ref: str) -> Iterator[ReviewStand]:
        """An agent and a tree at `ref`, for the length of a block."""
        raise NotImplementedError

    def close(self) -> None:
        """Done with this ground for good.

        Separate from leaving an `at` block, because a review reads
        the change, may write a standstill note and may answer a
        thread — three blocks that should not each pay for a tree, and
        for a container should not each be a different container. What
        `at` scopes is the *ref*; what this scopes is the ground.
        """


class WorktreeGround(ReviewGround):
    """A throwaway worktree beside the checkout, read by the shared
    sidecar. What every review used before sandboxes."""

    def __init__(
        self,
        cwd: Path,
        *,
        agent: ClaudeCode | None = None,
        worktrees: Worktrees | None = None,
    ) -> None:
        self._cwd = cwd
        self._agent = agent or ClaudeCode()
        self._worktrees = worktrees or Worktrees(cwd)

    @contextmanager
    def at(self, ref: str) -> Iterator[ReviewStand]:
        with self._worktrees.at(ref) as tree:
            yield ReviewStand(
                agent=self._agent,
                cwd=tree or self._cwd,
                at_ref=tree is not None,
            )
