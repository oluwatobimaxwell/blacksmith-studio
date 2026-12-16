"""`OwnerAccount`: the wizard's owner step. Makes the account in the instance's
Firebase project and on the instance, and keeps it as the instance's owner."""

from __future__ import annotations

import logging

from apps.users.services import FirebaseAuthError, FirebaseAuthService

from apps.instance.exceptions import SetupRefused
from apps.instance.models import InstanceSettings
from apps.instance.services.setup.setup_progress import SetupProgress
from apps.instance.services.setup.setup_step import SetupStep

logger = logging.getLogger(__name__)


class OwnerAccount:
    def __init__(self, firebase: FirebaseAuthService | None = None) -> None:
        self._firebase = firebase or FirebaseAuthService()

    def create(self, *, name: str, email: str, password: str):
        email = email.lower()
        try:
            uid = self._firebase.put_password_user(email=email, password=password, display_name=name)
            user, _ = self._firebase.get_or_create_user_for_claims(
                {'uid': uid, 'email': email, 'name': name}, bypass_sign_up_policy=True,
            )
        except FirebaseAuthError as exc:
            raise SetupRefused({'email': str(exc)}) from exc
        except Exception as exc:  # noqa: BLE001 — Firebase's reasons are logged, not shown
            logger.warning('owner step: Firebase would not make the account', exc_info=True)
            raise SetupRefused({
                'email': 'Firebase would not make the account. Check Email/Password sign-in is on in the project.',
            }) from exc
        row = InstanceSettings.load()
        row.owner = user
        row.save(update_fields=['owner', 'updated_at'])
        SetupProgress.mark_done(SetupStep.OWNER)
        return user
