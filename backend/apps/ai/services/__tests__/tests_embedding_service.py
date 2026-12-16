"""`EmbeddingService` unit tests.

The service writes via `Model.objects.filter(pk=...).update(...)`, so we
build a tiny in-Python stand-in (no DB) for the model class — that
keeps these tests runnable without pgvector in the test database.
"""

from __future__ import annotations

from unittest.mock import patch

from django.test import SimpleTestCase, override_settings

from apps.ai.framework.embeddings import StubEmbeddingProvider
from apps.ai.services.embedding_service import EmbeddingService


class _FakeManager:
    def __init__(self) -> None:
        self.update_calls: list[dict] = []

    def filter(self, **_kwargs) -> '_FakeManager':
        return self

    def update(self, **kwargs) -> int:
        self.update_calls.append(kwargs)
        return 1


class _FakeModelMeta(type):
    """Each subclass gets its own manager so test isolation is automatic."""

    def __new__(mcs, name, bases, attrs):
        cls = super().__new__(mcs, name, bases, attrs)
        cls.objects = _FakeManager()
        return cls


class _FakeModel(metaclass=_FakeModelMeta):
    pass


def _make_instance(
    text: str,
    *,
    embedding=None,
    embedding_text_hash: str = '',
    pk: str = 'fake-pk',
):
    cls = type('_Inst', (_FakeModel,), {'get_search_text': lambda self: text})
    inst = cls()
    inst.embedding = embedding
    inst.embedding_text_hash = embedding_text_hash
    inst.pk = pk
    return inst


class RefreshTests(SimpleTestCase):
    def setUp(self) -> None:
        # _record_usage writes an LLMUsage row, which is real-DB work
        # we don't need to exercise here. The usage path has its own
        # tests once the DB schema is in place.
        self.usage_patch = patch.object(
            EmbeddingService, '_record_usage', lambda *a, **kw: None,
        )
        self.usage_patch.start()
        self.addCleanup(self.usage_patch.stop)

    def test_refresh_embeds_when_hash_missing(self) -> None:
        inst = _make_instance('first body')
        updated = EmbeddingService(provider=StubEmbeddingProvider()).refresh(inst)
        self.assertTrue(updated)
        calls = type(inst).objects.update_calls
        self.assertEqual(len(calls), 1)
        self.assertIn('embedding', calls[0])
        self.assertIn('embedding_text_hash', calls[0])
        self.assertIn('embedding_updated_at', calls[0])

    def test_refresh_skips_when_hash_matches(self) -> None:
        provider = StubEmbeddingProvider()
        text = 'unchanged body'
        inst = _make_instance(
            text,
            embedding=provider.embed_texts([text]).vectors[0],
            embedding_text_hash=EmbeddingService.hash_text(text),
        )
        updated = EmbeddingService(provider=provider).refresh(inst)
        self.assertFalse(updated)
        self.assertEqual(type(inst).objects.update_calls, [])

    def test_refresh_clears_when_text_is_empty(self) -> None:
        inst = _make_instance(
            '',
            embedding=[0.1, 0.2],
            embedding_text_hash='stale-hash',
        )
        updated = EmbeddingService(provider=StubEmbeddingProvider()).refresh(inst)
        self.assertTrue(updated)
        call = type(inst).objects.update_calls[0]
        self.assertIsNone(call['embedding'])
        self.assertEqual(call['embedding_text_hash'], '')

    def test_refresh_empty_text_with_no_prior_embedding_is_noop(self) -> None:
        inst = _make_instance('')
        updated = EmbeddingService(provider=StubEmbeddingProvider()).refresh(inst)
        self.assertFalse(updated)
        self.assertEqual(type(inst).objects.update_calls, [])


class EmbedQueryTests(SimpleTestCase):
    def test_embed_query_returns_vector(self) -> None:
        with patch.object(EmbeddingService, '_record_usage', lambda *a, **kw: None):
            vector = EmbeddingService(provider=StubEmbeddingProvider()).embed_query('q')
        # Default stub dim mirrors the production FastEmbed default.
        self.assertEqual(len(vector), 384)


class DefaultProviderTests(SimpleTestCase):
    @override_settings(
        EMBEDDING_PROVIDER='stub',
        EMBEDDING_MODEL='stub-1',
        EMBEDDING_DIM=64,
    )
    def test_settings_pick_stub_when_configured(self) -> None:
        service = EmbeddingService()
        self.assertIsInstance(service.provider, StubEmbeddingProvider)
        self.assertEqual(service.provider.dimensions, 64)
