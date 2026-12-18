"""`SignInRefused`: a way in this instance does not offer, said so the person knows which one it does."""

from __future__ import annotations

from utils.refusal import Refusal

__all__ = ['SignInRefused']


class SignInRefused(Refusal):
    FIREBASE_ONLY = 'This Studio signs in with Firebase. Use the sign-in page.'
    PASSWORD_ONLY = 'This Studio signs in with its own accounts, not Firebase.'
