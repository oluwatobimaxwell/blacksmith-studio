"""`AccountEmail` — mail about a person's own account, sent to an address rather than through their inbox.

Account deletion needs this path: while an account is leaving it receives no notifications, and once erased it
has no inbox or address left, so these go to the address captured when they were written."""

from __future__ import annotations

from dataclasses import dataclass

from apps.notifications.emails.base import OperationalEmail

__all__ = ['AccountEmail']


@dataclass(frozen=True)
class AccountEmail(OperationalEmail):
    first_name: str = ''

    @classmethod
    def to(cls, email: str, first_name: str = '', **fields) -> 'AccountEmail':
        return cls(recipients=[email], first_name=first_name, **fields)

    def greeting(self) -> str:
        return f'Hi {self.first_name},' if self.first_name else 'Hi,'
