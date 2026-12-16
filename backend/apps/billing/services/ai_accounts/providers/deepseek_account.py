from __future__ import annotations

import requests

from apps.ai.ai_provider_vendor import AiProviderVendor
from apps.billing.services.ai_accounts.balance.ai_account_amount import AiAccountAmount
from apps.billing.services.ai_accounts.balance.ai_account_balance import AiAccountBalance
from apps.billing.services.ai_accounts.kinds.shared_balance_account import SharedBalanceAccount

__all__ = ['DeepseekAccount']

BALANCE_URL = 'https://api.deepseek.com/user/balance'
TIMEOUT_SECONDS = 3


class DeepseekAccount(SharedBalanceAccount):
    vendor = AiProviderVendor.DEEPSEEK

    def ask(self, key: str) -> AiAccountBalance:
        answer = requests.get(BALANCE_URL, headers={'Authorization': f'Bearer {key}'}, timeout=TIMEOUT_SECONDS)
        answer.raise_for_status()
        found = answer.json()
        return AiAccountBalance(
            is_available=bool(found.get('is_available')),
            amounts=tuple(
                AiAccountAmount(
                    currency=info.get('currency', ''),
                    total=info.get('total_balance', '0'),
                    topped_up=info.get('topped_up_balance', '0'),
                    granted=info.get('granted_balance', '0'),
                )
                for info in found.get('balance_infos') or []
            ),
        )
