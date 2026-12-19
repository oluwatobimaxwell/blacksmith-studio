"""`CollectedSignIn` — what the apps CLI is told when it polls its sign-in."""

from __future__ import annotations

from dataclasses import dataclass

from apps.studio_apps.models import DeveloperKey

__all__ = ['CollectedSignIn']


@dataclass(frozen=True)
class CollectedSignIn:
    #: A `DeveloperSignInState`, or `EXPIRED`, which is only ever an answer and never kept.
    state: str
    #: Only once approved: the key, and the whole key to keep.
    key: DeveloperKey | None = None
    shown: str = ''

    #: A sign-in past its ten minutes, never approved.
    EXPIRED = 'expired'
