"""`refresh_embedding` Celery task tests."""

from __future__ import annotations

from unittest.mock import MagicMock, patch

from django.test import SimpleTestCase

from apps.ai.tasks.refresh_embedding import refresh_embedding


def _fake_model_returning(instance):
    """Build a MagicMock model whose `objects.with_embedding().get()`
    returns `instance` (or raises `DoesNotExist` when `instance` is
    the sentinel string 'MISSING')."""

    fake_model = MagicMock()
    fake_model.DoesNotExist = type('DoesNotExist', (Exception,), {})
    qs = MagicMock()
    if instance == 'MISSING':
        qs.get.side_effect = fake_model.DoesNotExist
    else:
        qs.get.return_value = instance
    fake_model.objects.with_embedding.return_value = qs
    return fake_model


class RefreshEmbeddingTaskTests(SimpleTestCase):
    def test_no_model_returns_no_model_status(self) -> None:
        fake_ct = MagicMock(model_class=lambda: None)
        with patch(
            'django.contrib.contenttypes.models.ContentType.objects.get_for_id',
            return_value=fake_ct,
        ):
            result = refresh_embedding.run(99999, 'doesnt-matter')
        self.assertEqual(result['status'], 'no_model')

    def test_missing_instance_returns_vanished(self) -> None:
        fake_model = _fake_model_returning('MISSING')
        fake_ct = MagicMock(model_class=lambda: fake_model)
        with patch(
            'django.contrib.contenttypes.models.ContentType.objects.get_for_id',
            return_value=fake_ct,
        ):
            result = refresh_embedding.run(1, 'gone')
        self.assertEqual(result['status'], 'vanished')

    def test_refresh_returns_updated_when_service_updates(self) -> None:
        fake_model = _fake_model_returning(object())
        fake_ct = MagicMock(
            model_class=lambda: fake_model,
            app_label='projects',
            model='projectdocument',
            pk=42,
        )
        with patch(
            'django.contrib.contenttypes.models.ContentType.objects.get_for_id',
            return_value=fake_ct,
        ), patch(
            'apps.ai.services.embedding_service.EmbeddingService.__init__',
            return_value=None,
        ), patch(
            'apps.ai.services.embedding_service.EmbeddingService.refresh',
            return_value=True,
        ):
            result = refresh_embedding.run(42, 'inst-id')
        self.assertEqual(result['status'], 'updated')
        self.assertEqual(result['model'], 'projects.projectdocument')

    def test_refresh_returns_skipped_when_service_no_op(self) -> None:
        fake_model = _fake_model_returning(object())
        fake_ct = MagicMock(
            model_class=lambda: fake_model,
            app_label='ai',
            model='message',
            pk=7,
        )
        with patch(
            'django.contrib.contenttypes.models.ContentType.objects.get_for_id',
            return_value=fake_ct,
        ), patch(
            'apps.ai.services.embedding_service.EmbeddingService.__init__',
            return_value=None,
        ), patch(
            'apps.ai.services.embedding_service.EmbeddingService.refresh',
            return_value=False,
        ):
            result = refresh_embedding.run(7, 'inst-id')
        self.assertEqual(result['status'], 'skipped')


class RefreshEmbeddingStaleContentTypeTests(SimpleTestCase):
    """A job outliving the content-type ids it was queued with.

    `content_type_id` is captured when the signal fires; rebuilding the
    database reassigns those ids. The job then resolves to whichever
    model inherited the number and asks it for an embedding it has no
    manager method for — which crashed the worker in a retry loop
    rather than being recognised as the stale job it is.
    """

    def test_a_model_without_embeddings_is_treated_as_stale(self) -> None:
        from django.contrib.admin.models import LogEntry

        fake_ct = MagicMock(
            model_class=lambda: LogEntry,
            app_label='admin',
            model='logentry',
        )
        with patch(
            'django.contrib.contenttypes.models.ContentType.objects.get_for_id',
            return_value=fake_ct,
        ):
            result = refresh_embedding.run(99999, 'doesnt-matter')

        self.assertEqual(result['status'], 'not_searchable')
