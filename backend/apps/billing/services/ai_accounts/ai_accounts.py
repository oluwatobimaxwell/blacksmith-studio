"""`AiAccounts`: every AI provider an instance may hold an account with."""

from __future__ import annotations

from apps.billing.services.ai_accounts.kinds.ai_account import AiAccount
from apps.billing.services.ai_accounts.providers.anthropic_account import AnthropicAccount
from apps.billing.services.ai_accounts.providers.deepseek_account import DeepseekAccount
from apps.billing.services.ai_accounts.providers.openai_account import OpenAiAccount
from apps.billing.services.ai_accounts.providers.xai_account import XaiAccount

__all__ = ['AiAccounts']


class AiAccounts:
    #: In the order they are shown.
    ALL: tuple[type[AiAccount], ...] = (DeepseekAccount, AnthropicAccount, OpenAiAccount, XaiAccount)

    @classmethod
    def in_use(cls) -> list[AiAccount]:
        """Those the instance holds a key for."""
        return [account for account_cls in cls.ALL if (account := account_cls()).is_in_use]
