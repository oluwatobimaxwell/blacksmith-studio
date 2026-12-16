from __future__ import annotations

from dataclasses import dataclass

from apps.billing.services.ai_accounts.balance.ai_account_amount import AiAccountAmount

__all__ = ['AiAccountBalance']


@dataclass(frozen=True)
class AiAccountBalance:
    #: Whether it still covers calls.
    is_available: bool
    #: One for each currency the account holds.
    amounts: tuple[AiAccountAmount, ...]
