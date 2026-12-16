"""Post-save fan-out that schedules `refresh_embedding` for every
`SearchableModel` subclass.

Connected from `AiConfig.ready` so the receiver isn't installed until
the app registry has fully populated and every searchable model class
is known. Connecting per-model (rather than a global post_save
listener) means saves on non-searchable models bypass this codepath
entirely.

The enqueue is best-effort: if the Celery broker is down (CI without
Redis, dev without a running worker), the save still succeeds and the
embedding will be backfilled later by `manage.py refresh_embeddings`.
Same pattern as `consumers.persistence._dispatch_performance_debrief`.
"""

from __future__ import annotations

import logging

from django.apps import apps
from django.contrib.contenttypes.models import ContentType
from django.db import transaction
from django.db.models.signals import post_save

from utils.models import is_searchable

logger = logging.getLogger(__name__)


def _enqueue_for(instance) -> None:
    from apps.ai.tasks.refresh_embedding import refresh_embedding

    try:
        content_type = ContentType.objects.get_for_model(type(instance))
        refresh_embedding.delay(content_type.pk, str(instance.pk))
    except Exception:
        logger.exception(
            'failed to enqueue refresh_embedding for %s pk=%s',
            type(instance).__name__, instance.pk,
        )


def _schedule(sender, instance, **kwargs) -> None:
    transaction.on_commit(lambda: _enqueue_for(instance))


def connect() -> None:
    for model in apps.get_models():
        if is_searchable(model):
            post_save.connect(
                _schedule,
                sender=model,
                dispatch_uid=f'embedding-refresh:{model._meta.label}',
            )
