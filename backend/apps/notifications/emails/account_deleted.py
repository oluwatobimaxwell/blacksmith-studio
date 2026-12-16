from __future__ import annotations

from dataclasses import dataclass

from apps.notifications.emails.account_email import AccountEmail

__all__ = ['AccountDeletedEmail']


@dataclass(frozen=True)
class AccountDeletedEmail(AccountEmail):
    """The account is gone. Sent to the address it had, captured before it was erased."""

    template: str = 'notifications/email/account_deleted.html'

    def subject(self) -> str:
        return 'Your account has been deleted'

    def context(self, subject: str) -> dict:
        return {'subject': subject, 'greeting': self.greeting()}
