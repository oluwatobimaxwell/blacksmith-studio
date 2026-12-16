"""Backfill / re-embed command for a `SearchableModel` subclass.

Usage:
  python manage.py refresh_embeddings projects.ProjectDocument
  python manage.py refresh_embeddings sprints.Task --batch 50
  python manage.py refresh_embeddings ai.Message --all

`--all` forces a re-embed even when the text hash matches what's
stored — useful after switching embedding models / dimensions.
Otherwise the underlying task's hash-skip means only rows whose
search text has drifted get a new embedding.
"""

from __future__ import annotations

from django.apps import apps
from django.contrib.contenttypes.models import ContentType
from django.core.management.base import BaseCommand, CommandError

from utils.models import is_searchable

from apps.ai.tasks.refresh_embedding import refresh_embedding


class Command(BaseCommand):
    help = 'Enqueue refresh_embedding for every row of a SearchableModel.'

    def add_arguments(self, parser) -> None:
        parser.add_argument(
            'model_label',
            help='Dotted "app_label.ModelName" of the SearchableModel to refresh.',
        )
        parser.add_argument(
            '--batch',
            type=int,
            default=200,
            help='How many ids to load per page (default 200).',
        )
        parser.add_argument(
            '--all',
            action='store_true',
            help='Clear stored hash so every row is re-embedded.',
        )

    def handle(self, *args, **options) -> None:
        model_cls = self._resolve_model(options['model_label'])
        if options['all']:
            updated = model_cls.objects.update(embedding_text_hash='')
            self.stdout.write(self.style.WARNING(
                f'Cleared embedding_text_hash on {updated} rows.',
            ))

        content_type = ContentType.objects.get_for_model(model_cls)
        batch_size = max(1, int(options['batch']))

        ids = list(model_cls.objects.values_list('pk', flat=True))
        total = len(ids)
        self.stdout.write(f'Enqueuing {total} refresh_embedding jobs…')

        for start in range(0, total, batch_size):
            for pk in ids[start:start + batch_size]:
                refresh_embedding.delay(content_type.pk, str(pk))

        self.stdout.write(self.style.SUCCESS(f'Enqueued {total} jobs.'))

    def _resolve_model(self, label: str):
        try:
            app_label, model_name = label.split('.', 1)
        except ValueError as exc:
            raise CommandError(
                f'model_label must be "app_label.ModelName", got {label!r}.',
            ) from exc
        try:
            model_cls = apps.get_model(app_label, model_name)
        except LookupError as exc:
            raise CommandError(str(exc)) from exc
        if not is_searchable(model_cls):
            raise CommandError(
                f'{label} is not a concrete SearchableModel subclass.',
            )
        return model_cls
