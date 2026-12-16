"""Single source of truth for which provider answers an AI call.

Two independent dials:
  - `configured_provider()` — chat / text LLM provider (`AI_PROVIDER`
    env var; defaults to `deepseek`).
  - `configured_realtime_provider()` — voice provider (`REALTIME_PROVIDER`
    env var; defaults to `openai`).

Which model each job gets within the provider lives in `ModelRoles`
(`roles.py`), which reads the provider from here, so flipping providers
stays a one-env-var change instead of chasing hard-coded references
across the codebase.

`realtime_model_for_provider()` resolves the active realtime provider
to its concrete `AIModel`. Today the catalog has one entry
(`openai → GPT_REALTIME`); the map is the seam for adding a second
vendor without re-touching every voice call site.
"""

from __future__ import annotations

from typing import TYPE_CHECKING

from django.conf import settings

if TYPE_CHECKING:
    from apps.ai.framework.models.base import AIModel


DEFAULT_CHAT_PROVIDER = 'deepseek'
DEFAULT_REALTIME_PROVIDER = 'openai'


class UnknownRealtimeProvider(KeyError):
    """Raised when `REALTIME_PROVIDER` (or an explicit argument)
    names a vendor with no realtime `AIModel` in the catalog. Fails
    loud at first voice call so a typo doesn't silently fall back to
    a different vendor."""


class ProviderResolver:
    def chat_provider(self) -> str:
        return (
            getattr(settings, 'AI_PROVIDER', '') or DEFAULT_CHAT_PROVIDER
        ).strip().lower()

    def realtime_provider(self) -> str:
        return (
            getattr(settings, 'REALTIME_PROVIDER', '')
            or DEFAULT_REALTIME_PROVIDER
        ).strip().lower()


def configured_provider() -> str:
    """The active chat/text AI provider. `ModelRoles` reads it to pick
    each job's model."""
    return ProviderResolver().chat_provider()


def configured_realtime_provider() -> str:
    """The active realtime/voice provider. Decoupled from
    `configured_provider()` so the chat fleet can run on DeepSeek
    while voice continues on OpenAI's Realtime API."""
    return ProviderResolver().realtime_provider()


def realtime_model_for_provider(provider: str | None = None) -> 'AIModel':
    """Resolve the realtime `AIModel` for the active provider (or an
    explicit one). The map below is the single place to extend when
    a second realtime vendor lands — every voice call site reads from
    here, so adding `'elevenlabs': ELEVENLABS_REALTIME` (or similar)
    is the entire wiring."""
    # Imported lazily so a partial settings boot doesn't pull the
    # whole catalog before settings have been read.
    from apps.ai.framework.models import GPT_REALTIME, GROK_VOICE

    realtime_models: dict[str, 'AIModel'] = {
        'openai': GPT_REALTIME,
        'xai': GROK_VOICE,
    }
    slug = (provider or configured_realtime_provider()).strip().lower()
    try:
        return realtime_models[slug]
    except KeyError as exc:
        raise UnknownRealtimeProvider(
            f'No realtime AIModel registered for provider {slug!r}. '
            f'Known: {sorted(realtime_models)}.',
        ) from exc
