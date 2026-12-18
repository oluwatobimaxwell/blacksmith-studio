"""`PasswordResetRefused`: a reset link that no longer works."""

from __future__ import annotations

from utils.refusal import Refusal

__all__ = ['PasswordResetRefused']


class PasswordResetRefused(Refusal):
    EXPIRED = 'This password reset link has expired or was already used. Request a new one.'
