"""Add `completion_note` to `Task`.

Uses `SeparateDatabaseAndState` + raw `ALTER TABLE ADD COLUMN` — same
reason as `0017_task_domain_...`: Django's default `AddField` path
triggers a full SQLite table remake, which re-emits every index
including the pgvector `HNSW` (`WITH (m=…, ef_construction=…)`)
index that SQLite can't parse. Plain ADD COLUMN sidesteps the remake
and works on both backends.
"""

from __future__ import annotations

from django.db import migrations, models


def _add_column(apps, schema_editor):
    vendor = schema_editor.connection.vendor
    if vendor in {'sqlite', 'postgresql'}:
        schema_editor.execute(
            'ALTER TABLE "sprints_task" ADD COLUMN "completion_note" '
            "text NOT NULL DEFAULT ''",
        )
    else:
        raise NotImplementedError(
            f'Unsupported database vendor: {vendor!r}',
        )


def _drop_column(apps, schema_editor):
    schema_editor.execute(
        'ALTER TABLE "sprints_task" DROP COLUMN "completion_note"',
    )


class Migration(migrations.Migration):

    dependencies = [
        ('sprints', '0018_backfill_task_domain'),
    ]

    operations = [
        migrations.SeparateDatabaseAndState(
            state_operations=[
                migrations.AddField(
                    model_name='task',
                    name='completion_note',
                    field=models.TextField(blank=True, default=''),
                ),
            ],
            database_operations=[
                migrations.RunPython(_add_column, _drop_column),
            ],
        ),
    ]
