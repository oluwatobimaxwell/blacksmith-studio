"""`AiAccount`: an instance's own account with one AI provider. Each provider is a subclass, listed in `AiAccounts`."""

from __future__ import annotations

from abc import ABC, abstractmethod
from typing import ClassVar

from apps.ai.ai_provider_vendor import AiProviderVendor
from apps.ai.checks import KEY_BY_VENDOR
from apps.billing.services.ai_accounts.balance.ai_account_balance import AiAccountBalance
from utils.instance import InstanceValues

__all__ = ['AiAccount']


class AiAccount(ABC):
    vendor: ClassVar[AiProviderVendor]
    #: Whether the provider tells a key what is left on its account.
    shares_balance: ClassVar[bool]

    @property
    def name(self) -> str:
        return self.vendor.label

    @property
    def key(self) -> str:
        return InstanceValues.get(KEY_BY_VENDOR[self.vendor])

    @property
    def is_in_use(self) -> bool:
        return bool(self.key)

    @abstractmethod
    def balance(self) -> AiAccountBalance | None:
        """What is left, or None when it could not be read."""
