"""Embedding provider unit tests — pure Python, no DB.

`FastEmbedProvider.embed_texts` is mocked at the model-load boundary so
these tests don't pull the ONNX weights down or run inference. The
StubProvider's deterministic hashing is the substantive coverage and
the basis for every higher-level test of the service.
"""

from __future__ import annotations

from contextlib import contextmanager
from unittest.mock import MagicMock, patch

from django.test import SimpleTestCase

from apps.ai.framework.embeddings import (
    EmbeddingProviderUnavailable,
    EmbeddingResponse,
    FastEmbedProvider,
    StubEmbeddingProvider,
    UnknownEmbeddingVendor,
    get_embedding_provider_class,
)
from apps.ai.framework.embeddings import fastembed as fastembed_module


class StubEmbeddingProviderTests(SimpleTestCase):
    def test_deterministic_for_same_text(self) -> None:
        provider = StubEmbeddingProvider()
        a = provider.embed_texts(['hello world'])
        b = provider.embed_texts(['hello world'])
        self.assertEqual(a.vectors[0], b.vectors[0])

    def test_different_text_different_vector(self) -> None:
        provider = StubEmbeddingProvider()
        result = provider.embed_texts(['hello', 'world'])
        self.assertNotEqual(result.vectors[0], result.vectors[1])

    def test_respects_dimensions(self) -> None:
        provider = StubEmbeddingProvider(dimensions=128)
        result = provider.embed_texts(['x'])
        self.assertEqual(len(result.vectors[0]), 128)

    def test_default_dimensions_match_fastembed_default(self) -> None:
        # Stub should default to the same dim as the production
        # provider so tests using it transparently match field shapes.
        provider = StubEmbeddingProvider()
        result = provider.embed_texts(['x'])
        self.assertEqual(len(result.vectors[0]), 384)

    def test_returns_input_tokens(self) -> None:
        provider = StubEmbeddingProvider()
        result = provider.embed_texts(['four', 'six!!'])
        self.assertIsInstance(result, EmbeddingResponse)
        self.assertEqual(result.input_tokens, 4 + 5)


class FastEmbedProviderTests(SimpleTestCase):
    def test_initializes_with_defaults(self) -> None:
        provider = FastEmbedProvider()
        self.assertEqual(provider.model, 'BAAI/bge-small-en-v1.5')
        self.assertEqual(provider.dimensions, 384)

    def test_embed_texts_uses_loaded_model(self) -> None:
        fake_model = MagicMock()
        fake_model.embed.return_value = iter([[0.1, 0.2, 0.3]])
        with patch(
            'apps.ai.framework.embeddings.fastembed._load_model',
            return_value=fake_model,
        ):
            response = FastEmbedProvider().embed_texts(['hello'])
        self.assertEqual(response.vectors, [[0.1, 0.2, 0.3]])
        self.assertEqual(response.input_tokens, 5)
        fake_model.embed.assert_called_once_with(['hello'])


class ColdModelLoadTests(SimpleTestCase):
    """The image bakes the model in, but that warm is best-effort — a
    HuggingFace rate limit skips it. These cover the path where a
    worker takes the cache miss itself."""

    def setUp(self) -> None:
        fastembed_module._MODEL_CACHE.clear()
        self.addCleanup(fastembed_module._MODEL_CACHE.clear)

    def test_should_download_under_the_cross_process_guard(self) -> None:
        """Unguarded, a prefork pool that all miss at once interleaves
        writes into the shared cache dir and leaves a model that fails
        to load forever after."""
        entered: list[str] = []

        @contextmanager
        def tracking_guard():
            entered.append('guard')
            yield

        with patch.object(fastembed_module, '_download_guard', tracking_guard), \
                patch('fastembed.TextEmbedding') as text_embedding:
            text_embedding.side_effect = lambda **_: entered.append('load')
            fastembed_module._load_model('BAAI/bge-small-en-v1.5')

        self.assertEqual(entered, ['guard', 'load'])

    def test_should_report_a_failed_download_as_a_provider_outage(self) -> None:
        """`ai.refresh_embedding` retries on this error and nothing
        else — a raw fastembed error would drop the row's vector."""
        with patch('fastembed.TextEmbedding', side_effect=ValueError('429')):
            with self.assertRaises(EmbeddingProviderUnavailable) as caught:
                fastembed_module._load_model('BAAI/bge-small-en-v1.5')

        self.assertIn('BAAI/bge-small-en-v1.5', str(caught.exception))

    def test_should_load_the_model_once_per_process(self) -> None:
        with patch('fastembed.TextEmbedding') as text_embedding:
            fastembed_module._load_model('BAAI/bge-small-en-v1.5')
            fastembed_module._load_model('BAAI/bge-small-en-v1.5')

        text_embedding.assert_called_once()

    def test_should_still_load_when_the_lock_file_is_unwritable(self) -> None:
        """No writable temp dir is a reason to lose the guard, not a
        reason to lose embeddings."""
        with patch.object(
            fastembed_module.Path, 'open', side_effect=OSError('read-only'),
        ), patch('fastembed.TextEmbedding', return_value='model'):
            self.assertEqual(
                fastembed_module._load_model('BAAI/bge-small-en-v1.5'),
                'model',
            )


class RegistryTests(SimpleTestCase):
    def test_get_fastembed(self) -> None:
        self.assertIs(get_embedding_provider_class('fastembed'), FastEmbedProvider)

    def test_get_stub(self) -> None:
        self.assertIs(get_embedding_provider_class('stub'), StubEmbeddingProvider)

    def test_unknown_vendor_raises(self) -> None:
        with self.assertRaises(UnknownEmbeddingVendor):
            get_embedding_provider_class('made-up')
