"""`PasswordReset`: an account on this instance gets a new password from a link sent to its email."""

from __future__ import annotations

from django.utils import timezone

from utils.url_path import join_url

from apps.users.models import CustomUser
from apps.users.services.password_reset_code import PasswordResetCode
from apps.users.services.password_reset_refused import PasswordResetRefused

__all__ = ['PasswordReset']

#: The sign-in pages' reset page, which reads the code from `oobCode` as it does Firebase's.
RESET_PAGE = 'reset-password'


class PasswordReset:
    def send(self, email: str) -> None:
        """Emails a reset link to the active account with this email. Says nothing either way, so the page cannot be
        used to learn who has an account."""
        from apps.notifications.enums import NotificationEvent
        from apps.notifications.services.dispatcher import NotificationDispatcher

        user = CustomUser.objects.filter(email__iexact=email.strip(), is_active=True).first()
        if user is None:
            return
        NotificationDispatcher().dispatch(
            user=user,
            event=NotificationEvent.PASSWORD_RESET,
            subject_id=f'{user.pk}:{timezone.now().timestamp()}',
            context={'user_id': str(user.pk), 'reset_url': self._link(user)},
        )

    @staticmethod
    def confirm(code: str, new_password: str) -> CustomUser:
        """Sets the new password on the account the code was made for. Raises `PasswordResetRefused`."""
        user = PasswordResetCode.user_for(code)
        if user is None:
            raise PasswordResetRefused(PasswordResetRefused.EXPIRED)
        user.set_password(new_password)
        user.save(update_fields=['password'])
        return user

    @staticmethod
    def _link(user: CustomUser) -> str:
        from apps.organizations.workspace import Workspace

        return f'{join_url(Workspace.team_app_url(), RESET_PAGE)}?oobCode={PasswordResetCode.make(user)}'
