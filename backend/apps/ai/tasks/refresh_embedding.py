"""Celery wrapper around `EmbeddingService.refresh`.

Wired via a `post_save` signal in `apps.ai.apps.AIConfig.ready`, so any
save on a `SearchableModel` subclass enqueues exactly one job. The
service's hash-skip keeps this cheap: a save that doesn't change the
search text returns without an API call.

Retries on `EmbeddingProviderUnavailable` only — non-provider failures
(missing row, bad config) should fail loudly, not silently respin.
"""

from __future__ import annotations

import logging

from celery import shared_task
from django.contrib.contenttypes.models import ContentType

from apps.ai.framework.embeddings import EmbeddingProviderUnavailable

logger = logging.getLogger('apps.ai.tasks.refresh_embedding')


@shared_task(
    name='ai.refresh_embedding',
    bind=True,
    max_retries=5,
    default_retry_delay=10,
    autoretry_for=(EmbeddingProviderUnavailable,),
    retry_backoff=True,
    retry_backoff_max=300,
    ignore_result=True,
)
def refresh_embedding(self, content_type_id: int, instance_id: str) -> dict[str, str]:
    from apps.ai.services.embedding_service import EmbeddingService

    try:
        ct = ContentType.objects.get_for_id(content_type_id)
    except ContentType.DoesNotExist:
        # Stale celery job from a previous DB state (test reset,
        # migration rebuild, etc.) — the ContentType id is gone, so
        # there's nothing to refresh. Don't retry; that just floods
        # the worker with the same error.
        logger.warning(
            'refresh_embedding: content_type %s no longer exists '
            '(stale job?)', content_type_id,
        )
        return {'status': 'stale_content_type'}
    model_cls = ct.model_class()
    if model_cls is None:
        logger.warning(
            'refresh_embedding: content_type %s has no model class',
            content_type_id,
        )
        return {'status': 'no_model'}

    if not hasattr(model_cls.objects, 'with_embedding'):
        # The other half of the stale-job case above. The job carries
        # a `content_type_id` captured at enqueue time, and a rebuilt
        # database reassigns those ids — so a job queued for a
        # searchable model resolves to whichever model inherited the
        # number (`admin.logentry`, in the wild). Asked for the
        # manager method, not for `SearchableModel`, because that is
        # the thing whose absence raised.
        logger.warning(
            'refresh_embedding: content_type %s is %s.%s, which carries '
            'no embedding (stale job?)',
            content_type_id, ct.app_label, ct.model,
        )
        return {'status': 'not_searchable'}

    # `with_embedding()` opts out of the default defer on
    # SearchableManager so the service can compare the existing hash
    # without a second round trip.
    try:
        instance = model_cls.objects.with_embedding().get(pk=instance_id)
    except model_cls.DoesNotExist:
        return {'status': 'vanished'}

    updated = EmbeddingService().refresh(instance)
    return {
        'status': 'updated' if updated else 'skipped',
        'model': f'{ct.app_label}.{ct.model}',
        'id': str(instance_id),
    }
