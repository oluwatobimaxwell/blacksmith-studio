from __future__ import annotations

import hashlib

from apps.ai.framework.embeddings.base import EmbeddingProvider, EmbeddingResponse


class StubEmbeddingProvider(EmbeddingProvider):
    """Deterministic, offline embedding provider for tests.

    Hashes each input to seed a pseudo-vector so identical texts always
    embed to the same vector — lets tests assert hash-skip behaviour
    without a live API.
    """

    vendor = 'stub'

    def __init__(self, model: str = 'stub-1', *, dimensions: int = 384) -> None:
        super().__init__()
        self._model = model
        self._dimensions = dimensions

    def embed_texts(self, texts: list[str]) -> EmbeddingResponse:
        vectors = [self._vector_for(t) for t in texts]
        return EmbeddingResponse(
            vectors=vectors,
            input_tokens=sum(len(t) for t in texts),
        )

    def _vector_for(self, text: str) -> list[float]:
        digest = hashlib.sha256(text.encode('utf-8')).digest()
        floats: list[float] = []
        i = 0
        while len(floats) < self._dimensions:
            byte = digest[i % len(digest)]
            floats.append((byte / 255.0) - 0.5)
            i += 1
        return floats
