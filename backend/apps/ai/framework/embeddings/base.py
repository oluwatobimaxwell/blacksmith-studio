from __future__ import annotations

from abc import ABC, abstractmethod
from dataclasses import dataclass
from typing import ClassVar


class EmbeddingProviderUnavailable(RuntimeError):
    """Raised when an embedding provider returns a terminal upstream
    failure after the SDK's own retry budget has been exhausted."""


@dataclass(frozen=True)
class EmbeddingResponse:
    """One batched embedding call, normalised across providers.

    `vectors[i]` is the embedding for the i-th input text. `input_tokens`
    rolls every input text together for token-ledger attribution.
    """

    vectors: list[list[float]]
    input_tokens: int


class EmbeddingProvider(ABC):
    """Base for embedding providers. Mirrors `LLMProvider` so the
    embeddings registry slots into the same mental model — `vendor`
    class-attr + `embed_texts(...)` is the whole surface."""

    vendor: ClassVar[str]

    def __init__(self) -> None:
        self._model: str = ''
        self._dimensions: int = 0

    @property
    def model(self) -> str:
        return self._model

    @property
    def dimensions(self) -> int:
        return self._dimensions

    @abstractmethod
    def embed_texts(self, texts: list[str]) -> EmbeddingResponse:
        """Embed a batch of texts in one call.

        Empty inputs are filtered by the caller; providers can assume
        every entry is a non-empty string.
        """
