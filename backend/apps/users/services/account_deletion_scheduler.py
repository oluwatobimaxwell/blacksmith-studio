"""`AccountDeletionScheduler` — asking for an account to be deleted, and changing one's mind by signing in."""

from __future__ import annotations

from datetime import timedelta

from django.db import transaction
from django.utils import timezone
from rest_framework_simplejwt.token_blacklist.models import BlacklistedToken, OutstandingToken

from apps.notifications.emails import AccountDeletionCancelledEmail, AccountDeletionScheduledEmail

from apps.users.models import AccountDeletion, AccountExitFeedback, LeaveReason
from apps.users.services.firebase_service import FirebaseAuthService
from apps.users.services.account_deletion_error import AccountDeletionError

__all__ = ['AccountDeletionScheduler', 'GRACE_PERIOD']

#: How long an account waits before it is erased, so a change of mind costs only a sign-in.
GRACE_PERIOD = timedelta(days=14)


class AccountDeletionScheduler:
    @staticmethod
    def pending(user) -> AccountDeletion | None:
        return AccountDeletion.objects.filter(user=user, erased_at__isnull=True).first()

    def status(self, user) -> dict:
        """The reasons to pick from, when the account goes if that is set, and how long the wait is."""
        deletion = self.pending(user)
        return {
            'reasons': [{'value': value, 'label': label} for value, label in LeaveReason.choices],
            'scheduled_for': deletion.scheduled_for if deletion else None,
            'grace_days': GRACE_PERIOD.days,
        }

    @transaction.atomic
    def schedule(self, user, *, reason: str, details: str, confirm_email: str) -> AccountDeletion:
        """Their reason is kept apart from them; their account stops receiving anything and is erased after the
        grace period. Every session they hold ends, Firebase's on every device included, so the next visit is a
        deliberate sign-in, which would keep the account."""
        if confirm_email.strip().lower() != user.email.lower():
            raise AccountDeletionError('Type the email address you sign in with to confirm.')
        details = details.strip()
        if reason == LeaveReason.OTHER and not details:
            raise AccountDeletionError('Tell us a little about why you are leaving.')
        AccountExitFeedback.objects.create(reason=reason, details=details)
        deletion, _ = AccountDeletion.objects.update_or_create(
            user=user, defaults={'scheduled_for': timezone.now() + GRACE_PERIOD, 'erased_at': None},
        )
        self._end_sessions(user)
        if user.firebase_uid:
            transaction.on_commit(lambda: FirebaseAuthService().end_sessions(user.firebase_uid))
        transaction.on_commit(lambda: AccountDeletionScheduledEmail.to(
            user.email, user.first_name, scheduled_for=deletion.scheduled_for,
        ).send())
        return deletion

    def cancel_on_sign_in(self, user) -> bool:
        """Signing in while the account waits keeps it. Returns whether there was a deletion to cancel."""
        deletion = self.pending(user)
        if deletion is None:
            return False
        deletion.delete()
        transaction.on_commit(lambda: AccountDeletionCancelledEmail.to(user.email, user.first_name).send())
        return True

    @staticmethod
    def _end_sessions(user) -> None:
        for token in OutstandingToken.objects.filter(user=user):
            BlacklistedToken.objects.get_or_create(token=token)
