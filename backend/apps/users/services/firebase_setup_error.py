"""`FirebaseSetupError` — this server's Firebase sign-in is not set up, or its credentials do not load.

Its message names paths and the library's own error, so it is for the log: the person is told `DETAIL`.
"""

from __future__ import annotations

__all__ = ['FirebaseSetupError']


class FirebaseSetupError(Exception):
    DETAIL = 'Sign-in is not set up on this Studio yet. Contact your Studio administrator.'
