from __future__ import annotations

from apps.ai.ai_provider_vendor import AiProviderVendor
from apps.billing.services.ai_accounts.kinds.unshared_balance_account import UnsharedBalanceAccount

__all__ = ['OpenAiAccount']


class OpenAiAccount(UnsharedBalanceAccount):
    vendor = AiProviderVendor.OPENAI
