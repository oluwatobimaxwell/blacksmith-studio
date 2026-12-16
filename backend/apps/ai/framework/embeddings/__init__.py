from .base import (
    EmbeddingProvider,
    EmbeddingProviderUnavailable,
    EmbeddingResponse,
)
from .fastembed import FastEmbedProvider
from .stub import StubEmbeddingProvider


_PROVIDER_BY_VENDOR: dict[str, type[EmbeddingProvider]] = {
    'fastembed': FastEmbedProvider,
    'stub': StubEmbeddingProvider,
}


class UnknownEmbeddingVendor(KeyError):
    """Raised when settings.EMBEDDING_PROVIDER names a vendor with no
    registered embedding provider class."""


def get_embedding_provider_class(vendor: str) -> type[EmbeddingProvider]:
    try:
        return _PROVIDER_BY_VENDOR[vendor]
    except KeyError as exc:
        raise UnknownEmbeddingVendor(
            f'No EmbeddingProvider registered for vendor {vendor!r}. '
            f'Known: {sorted(_PROVIDER_BY_VENDOR)}.',
        ) from exc


__all__ = [
    'EmbeddingProvider',
    'EmbeddingProviderUnavailable',
    'EmbeddingResponse',
    'FastEmbedProvider',
    'StubEmbeddingProvider',
    'UnknownEmbeddingVendor',
    'get_embedding_provider_class',
]
