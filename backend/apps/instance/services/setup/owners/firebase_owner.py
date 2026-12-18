"""`FirebaseOwner`: the owner's account on an instance that signs in with Firebase, made in its Firebase project and
on the instance."""

from __future__ import annotations

import logging

from apps.users.models import CustomUser
from apps.users.services import FirebaseAuthError, FirebaseAuthService

from apps.instance.exceptions import SetupRefused

logger = logging.getLogger(__name__)

__all__ = ['FirebaseOwner']


class FirebaseOwner:
    def __init__(self, firebase: FirebaseAuthService | None = None) -> None:
        self._firebase = firebase or FirebaseAuthService()

    def make(self, *, name: str, email: str, password: str) -> CustomUser:
        try:
            uid = self._firebase.put_password_user(email=email, password=password, display_name=name)
            user, _ = self._firebase.get_or_create_user_for_claims(
                {'uid': uid, 'email': email, 'name': name},
                bypass_sign_up_policy=True,
            )
        except FirebaseAuthError as exc:
            raise SetupRefused({'email': exc.said}) from exc
        except Exception as exc:  # noqa: BLE001 — Firebase's reasons are logged, not shown
            logger.warning('owner step: Firebase would not make the account', exc_info=True)
            raise SetupRefused(
                {
                    'email': 'Firebase would not make the account. Check Email/Password sign-in is on in the project.',
                }
            ) from exc
        return user
