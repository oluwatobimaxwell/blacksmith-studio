from .anthropic import AnthropicProvider
from .anthropic_files import AnthropicFileStore
from .deepseek_files import DeepSeekFileStore
from .base import LLMProvider, ProviderResponse
from .deepseek import DeepSeekProvider
from .openai import OpenAIProvider
from .realtime_base import (
    RealtimeProvider,
    RealtimeSession,
    RealtimeSessionError,
)

# Vendor → concrete provider class, keyed by capability. `AIModel`
# resolves `(vendor, capability)` here so chat / realtime profiles
# don't have to repeat the provider class. New vendor = a new provider
# module under this folder + one entry in the appropriate map below.
_LLM_PROVIDER_BY_VENDOR: dict[str, type[LLMProvider]] = {
    'anthropic': AnthropicProvider,
    'deepseek': DeepSeekProvider,
    'openai': OpenAIProvider,
}

# Voice is registered by a product that has calls; Studio has none.
_REALTIME_PROVIDER_BY_VENDOR: dict[str, type[RealtimeProvider]] = {}


def register_realtime_provider(vendor: str, provider: type[RealtimeProvider]) -> None:
    _REALTIME_PROVIDER_BY_VENDOR[vendor] = provider


class UnknownVendor(KeyError):
    """Raised when an `AIModel` profile declares a vendor with no
    registered provider class for its capability."""


def get_llm_provider_class(vendor: str) -> type[LLMProvider]:
    try:
        return _LLM_PROVIDER_BY_VENDOR[vendor]
    except KeyError as exc:
        raise UnknownVendor(
            f'No LLMProvider registered for vendor {vendor!r}. '
            f'Known: {sorted(_LLM_PROVIDER_BY_VENDOR)}.',
        ) from exc


def get_realtime_provider_class(vendor: str) -> type[RealtimeProvider]:
    try:
        return _REALTIME_PROVIDER_BY_VENDOR[vendor]
    except KeyError as exc:
        raise UnknownVendor(
            f'No RealtimeProvider registered for vendor {vendor!r}. '
            f'Known: {sorted(_REALTIME_PROVIDER_BY_VENDOR)}.',
        ) from exc


__all__ = [
    'AnthropicFileStore',
    'DeepSeekFileStore',
    'AnthropicProvider',
    'DeepSeekProvider',
    'LLMProvider',
    'OpenAIProvider',
    'ProviderResponse',
    'RealtimeProvider',
    'RealtimeSession',
    'RealtimeSessionError',
    'UnknownVendor',
    'get_llm_provider_class',
    'get_realtime_provider_class',
    'register_realtime_provider',
]
