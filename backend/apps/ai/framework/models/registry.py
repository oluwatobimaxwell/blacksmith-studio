"""Lookup of `AIModel` instances by stable string id.

Two reach paths to the same instance:
  - Named import for code: `from ...catalog import CLAUDE_OPUS_47`.
  - String lookup for DB-stored / env-config ids: `get_model('claude-opus-4-7')`.

Raises `UnknownModel` for unknown ids — a typo in config should
fail loud at boot, not silently fall back to a default.
"""

from __future__ import annotations

from apps.ai.framework.models import catalog
from apps.ai.framework.models.base import AIModel


class UnknownModel(KeyError):
    """Raised when `get_model` is handed an id no catalog entry
    matches. Lives in this module so callers can `try/except` it
    without importing the catalog itself."""


def _build_index() -> dict[str, AIModel]:
    return {
        value.id: value
        for value in vars(catalog).values()
        if isinstance(value, AIModel)
    }


_INDEX: dict[str, AIModel] = _build_index()

#: Ids a provider reports that are another catalogue entry by a
#: different name. `deepseek-chat` and `deepseek-v4-flash` are DeepSeek's
#: earlier names for its Flash model, still accepted and still on rows
#: recorded under them, which priced at nothing until they resolved.
_ALIASES: dict[str, str] = {
    'deepseek-chat': 'deepseek-flash',
    'deepseek-v4-flash': 'deepseek-flash',
}


def get_model(model_id: str) -> AIModel:
    for candidate in (model_id, _base_id(model_id)):
        # A context-window variant — `deepseek-v4-pro[1m]` is
        # `deepseek-v4-pro` with a larger window, billed at the same
        # rates. Providers and the Claude Code CLI both name variants
        # this way, and an unrecognised id prices at nothing, so the
        # whole run would record its tokens and charge for none of
        # them without ever failing.
        if candidate in _INDEX:
            return _INDEX[candidate]
        if candidate in _ALIASES:
            return _INDEX[_ALIASES[candidate]]
    raise UnknownModel(
        f'No AIModel registered for id {model_id!r}. '
        f'Known: {sorted(_INDEX)}.',
    )


def _base_id(model_id: str) -> str:
    """A variant id without its suffix. `claude-opus-5[1m]` is
    `claude-opus-5`; anything with no suffix is itself."""
    head, sep, _ = (model_id or '').partition('[')
    return head if sep else model_id


def all_models() -> list[AIModel]:
    """Stable-ordered list of every registered model. Used by FE
    catalogue endpoints and admin tooling."""
    return sorted(_INDEX.values(), key=lambda m: (m.vendor, m.id))
