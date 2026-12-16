"""`LeavingAccounts` — whether someone has asked for their account to be deleted, so nothing more reaches them."""

from __future__ import annotations

from collections.abc import Iterable

from apps.users.models import AccountDeletion

__all__ = ['LeavingAccounts']


class LeavingAccounts:
    @staticmethod
    def is_leaving(user) -> bool:
        """Set to be erased, or already erased."""
        return AccountDeletion.objects.filter(user_id=getattr(user, 'pk', None)).exists()

    @staticmethod
    def leaving_emails(emails: Iterable[str]) -> set[str]:
        """Which of these addresses belong to accounts set to be erased, lower-cased."""
        wanted = {email.lower() for email in emails if email}
        if not wanted:
            return set()
        found = AccountDeletion.objects.filter(user__email__in=wanted).values_list('user__email', flat=True)
        return {email.lower() for email in found}
