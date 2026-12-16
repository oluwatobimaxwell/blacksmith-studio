"""`EmbeddingService` — single entry point for read/write of vectors.

Every call site that needs to embed something goes through this class.
It owns:
  - provider resolution (settings.EMBEDDING_PROVIDER + EMBEDDING_MODEL),
  - text-hash idempotency (re-saves of unchanged text don't burn API calls),
  - usage-ledger recording (every embedding call lands in `LLMUsage`),
  - query embedding for `SearchableManager.semantic_search`.
"""

from __future__ import annotations

import hashlib
from typing import TYPE_CHECKING

from django.conf import settings
from django.utils import timezone

from apps.ai.framework.embeddings import (
    EmbeddingProvider,
    get_embedding_provider_class,
)

if TYPE_CHECKING:
    from utils.models import SearchableModel


class EmbeddingService:
    def __init__(self, provider: EmbeddingProvider | None = None) -> None:
        self._provider = provider or self._build_default_provider()

    @property
    def provider(self) -> EmbeddingProvider:
        return self._provider

    def refresh(self, instance: 'SearchableModel') -> bool:
        """Re-embed `instance` if its search text has changed.

        Returns True when the row was updated, False when the text hash
        matched what's already stored (no provider call made).
        """
        text = instance.get_search_text()
        if not text:
            return self._clear(instance)

        text_hash = self.hash_text(text)
        if text_hash == instance.embedding_text_hash and instance.embedding is not None:
            return False

        response = self._provider.embed_texts([text])
        vector = response.vectors[0]
        self._record_usage(response, instance)

        type(instance).objects.filter(pk=instance.pk).update(
            embedding=vector,
            embedding_text_hash=text_hash,
            embedding_updated_at=timezone.now(),
        )
        return True

    def embed_query(self, query: str) -> list[float]:
        response = self._provider.embed_texts([query])
        self._record_usage(response, instance=None)
        return response.vectors[0]

    @staticmethod
    def hash_text(text: str) -> str:
        return hashlib.sha256(text.encode('utf-8')).hexdigest()

    def _clear(self, instance: 'SearchableModel') -> bool:
        if instance.embedding is None and not instance.embedding_text_hash:
            return False
        type(instance).objects.filter(pk=instance.pk).update(
            embedding=None,
            embedding_text_hash='',
            embedding_updated_at=timezone.now(),
        )
        return True

    def _record_usage(
        self,
        response,
        instance: 'SearchableModel | None',
    ) -> None:
        from apps.ai.framework.models.usage import TokenLedger
        from apps.ai.framework.models.usage_scope import UsageScope

        TokenLedger().record_embedding(
            scope=UsageScope(),
            provider=self._provider.vendor,
            model=self._provider.model,
            input_tokens=response.input_tokens,
        )

    @staticmethod
    def _build_default_provider() -> EmbeddingProvider:
        vendor = (getattr(settings, 'EMBEDDING_PROVIDER', 'voyage') or 'voyage').strip().lower()
        provider_cls = get_embedding_provider_class(vendor)
        model = getattr(settings, 'EMBEDDING_MODEL', '') or ''
        dimensions = int(getattr(settings, 'EMBEDDING_DIM', 1024))
        if model:
            return provider_cls(model=model, dimensions=dimensions)
        return provider_cls(dimensions=dimensions)
