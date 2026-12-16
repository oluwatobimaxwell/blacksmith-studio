"""`UnsharedBalanceAccount`: an account whose provider does not tell a key its balance."""

from __future__ import annotations

from apps.billing.services.ai_accounts.kinds.ai_account import AiAccount

__all__ = ['UnsharedBalanceAccount']


class UnsharedBalanceAccount(AiAccount):
    shares_balance = False

    def balance(self) -> None:
        return None
