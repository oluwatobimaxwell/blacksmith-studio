from __future__ import annotations

from dataclasses import dataclass

from apps.notifications.emails.account_email import AccountEmail
from apps.notifications.emails.email_product import EmailProduct

__all__ = ['AccountDeletionCancelledEmail']


@dataclass(frozen=True)
class AccountDeletionCancelledEmail(AccountEmail):
    """They signed in while their account was set to be deleted, so it is staying."""

    template: str = 'notifications/email/account_deletion_cancelled.html'

    def subject(self) -> str:
        return 'Your account is staying'

    def context(self, subject: str) -> dict:
        return {
            'subject': subject,
            'greeting': self.greeting(),
            'cta_url': self.site_url(),
            'cta_label': f'Open {EmailProduct.opening(self.site_url()).name}',
        }
