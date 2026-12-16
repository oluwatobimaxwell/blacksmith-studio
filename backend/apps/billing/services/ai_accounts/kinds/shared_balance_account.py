"""`SharedBalanceAccount`: an account whose provider tells a key its balance. A subclass says how to ask."""

from __future__ import annotations

import hashlib
import logging
from abc import abstractmethod

import requests
from django.core.cache import cache

from apps.billing.services.ai_accounts.balance.ai_account_balance import AiAccountBalance
from apps.billing.services.ai_accounts.kinds.ai_account import AiAccount

logger = logging.getLogger(__name__)

__all__ = ['SharedBalanceAccount']

#: How long an answer is kept, so every page open across every admin is not a call to the provider; a failure is kept less.
CACHE_SECONDS = 60
FAILURE_CACHE_SECONDS = 15
NOT_CACHED = ()


class SharedBalanceAccount(AiAccount):
    shares_balance = True

    def balance(self) -> AiAccountBalance | None:
        key = self.key
        cache_key = f'ai-balance:{self.vendor}:{hashlib.sha256(key.encode()).hexdigest()[:16]}'
        found = cache.get(cache_key, default=NOT_CACHED)
        if found == NOT_CACHED:
            found = self._asked(key)
            cache.set(cache_key, found, CACHE_SECONDS if found is not None else FAILURE_CACHE_SECONDS)
        return found

    def _asked(self, key: str) -> AiAccountBalance | None:
        try:
            return self.ask(key)
        except (requests.RequestException, ValueError):
            logger.warning('ai balance: %s did not answer', self.name, exc_info=True)
            return None

    @abstractmethod
    def ask(self, key: str) -> AiAccountBalance:
        """The provider's answer. Raises `requests.RequestException` or `ValueError` when it gives none."""
