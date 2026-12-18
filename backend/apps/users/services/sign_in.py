"""`SignIn`: how people sign in to this instance. Our cloud signs in with Firebase. A self-hosted instance signs in as its
setup chose; one set up before there was a choice keeps Firebase if it has a Firebase project, else its own accounts."""

from __future__ import annotations

from utils.instance import Instance, InstanceValues

from apps.users.models.enums import SignInMethod
from apps.users.services.sign_in_refused import SignInRefused

__all__ = ['SignIn']


class SignIn:
    @staticmethod
    def method() -> SignInMethod:
        if not Instance.is_self_hosted():
            return SignInMethod.FIREBASE
        chosen = InstanceValues.get('SIGN_IN_METHOD')
        if chosen in SignInMethod.values:
            return SignInMethod(chosen)
        return SignInMethod.FIREBASE if InstanceValues.get('FIREBASE_PROJECT_ID') else SignInMethod.PASSWORD

    @classmethod
    def uses_firebase(cls) -> bool:
        return cls.method() is SignInMethod.FIREBASE

    @classmethod
    def require(cls, method: SignInMethod) -> None:
        """Refuses a way in this instance does not offer. Raises `SignInRefused`."""
        if cls.method() is method:
            return
        raise SignInRefused(
            SignInRefused.PASSWORD_ONLY if method is SignInMethod.FIREBASE else SignInRefused.FIREBASE_ONLY,
        )
