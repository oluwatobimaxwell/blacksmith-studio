"""`BegunSignIn` — what the apps CLI is told when its sign-in begins."""

from __future__ import annotations

from dataclasses import dataclass

__all__ = ['BegunSignIn']


@dataclass(frozen=True)
class BegunSignIn:
    #: Only the CLI holds this; it polls with it.
    device_code: str
    user_code: str
    #: Where the person approves it, the code filled in.
    verification_url: str
    #: Seconds.
    expires_in: int
    #: Seconds the CLI waits between polls.
    interval: int
