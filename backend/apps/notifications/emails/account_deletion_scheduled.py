from __future__ import annotations

from dataclasses import dataclass

from apps.notifications.emails.account_email import AccountEmail

__all__ = ['AccountDeletionScheduledEmail']


@dataclass(frozen=True)
class AccountDeletionScheduledEmail(AccountEmail):
    """Their account is set to be erased, and signing in before then keeps it."""

    scheduled_for: object = None
    template: str = 'notifications/email/account_deletion_scheduled.html'

    def subject(self) -> str:
        return 'Your account will be deleted'

    def context(self, subject: str) -> dict:
        return {
            'subject': subject,
            'greeting': self.greeting(),
            'scheduled_for': self.scheduled_for,
            'cta_url': self.site_url(),
            'cta_label': 'Sign in to keep my account',
        }
