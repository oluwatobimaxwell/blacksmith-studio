"""Which model does which job, per provider: the one place to change it.

`chat` answers every agent turn, on every plan, and does any job not named here.
`premium` writes where quality dominates (tickets, research). `fast`
makes high-volume, low-stakes calls (routing, claim checks); it is the
chat model unless a provider names a cheaper one.

To move a provider to another model, change its id here: the agents,
the router, web research and the claim checker all read it. The id must be in the catalogue (`catalog/`), which says what the
model costs and whether it reads images.
"""

from __future__ import annotations

from apps.ai.framework.models.base import AIModel
from apps.ai.framework.models.provider_resolver import configured_provider
from apps.ai.framework.models.registry import get_model

__all__ = ['ModelRoles']

_ROLES: dict[str, dict[str, str]] = {
    'deepseek': {'chat': 'deepseek-flash', 'premium': 'deepseek-v4-pro'},
    'anthropic': {'chat': 'claude-sonnet-4-6', 'premium': 'claude-opus-4-7', 'fast': 'claude-haiku-4-5-20251001'},
    'openai': {'chat': 'gpt-4o'},
}


class ModelRoles:
    CHAT = 'chat'
    PREMIUM = 'premium'
    FAST = 'fast'

    def __init__(self, provider: str | None = None) -> None:
        # An unknown provider raises: a typo in `AI_PROVIDER` should fail
        # loud, not quietly run every agent on another vendor.
        self._roles = _ROLES[provider.strip().lower() if provider else configured_provider()]

    def model(self, role: str) -> AIModel:
        return get_model(self._roles.get(role) or self._roles[self.CHAT])
