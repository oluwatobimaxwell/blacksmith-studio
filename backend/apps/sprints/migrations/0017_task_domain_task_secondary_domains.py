"""Add `domain` + `secondary_domains` to `Task`.

Done as raw `ALTER TABLE ADD COLUMN` via `SeparateDatabaseAndState`
rather than Django's default `AddField` path because the latter,
on SQLite, triggers a full table-remake to accommodate the JSON
CHECK constraint. The remake re-emits every index on the table —
including the pgvector `HNSW` index, whose `WITH (m=…, ef_construction=…)`
syntax SQLite doesn't understand. Plain ADD COLUMN sidesteps the
remake entirely and works on both backends.

`state_operations` tells Django's migration state that these fields
exist (so model introspection / ORM queries / subsequent migrations
see them); `database_operations` issues the actual DDL via a vendor-
aware RunPython so we get `jsonb` on Postgres and `text` on SQLite
without one path breaking the other.
"""

from __future__ import annotations

from django.db import migrations, models


_DOMAIN_CHOICES = [
    ('frontend', 'Frontend'),
    ('backend', 'Backend'),
    ('design', 'Design'),
    ('devops', 'DevOps'),
    ('qa', 'QA'),
    ('generic', 'Generic'),
]


def _add_columns(apps, schema_editor):
    vendor = schema_editor.connection.vendor
    if vendor == 'sqlite':
        # SQLite 3.35+ supports `ALTER TABLE ADD COLUMN ... NOT NULL
        # DEFAULT 'literal'` without a table remake.
        schema_editor.execute(
            'ALTER TABLE "sprints_task" ADD COLUMN "domain" '
            "varchar(16) NOT NULL DEFAULT 'generic'",
        )
        schema_editor.execute(
            'ALTER TABLE "sprints_task" ADD COLUMN '
            '"secondary_domains" text NOT NULL DEFAULT \'[]\'',
        )
    elif vendor == 'postgresql':
        schema_editor.execute(
            'ALTER TABLE "sprints_task" ADD COLUMN "domain" '
            "varchar(16) NOT NULL DEFAULT 'generic'",
        )
        # `jsonb` matches what `JSONField` would emit on Postgres so
        # downstream ORM reads / writes don't need a type cast.
        schema_editor.execute(
            'ALTER TABLE "sprints_task" ADD COLUMN '
            '"secondary_domains" jsonb NOT NULL DEFAULT \'[]\'::jsonb',
        )
    else:
        raise NotImplementedError(
            f'Unsupported database vendor for this migration: {vendor!r}',
        )


def _drop_columns(apps, schema_editor):
    # Both SQLite (3.35+) and Postgres support DROP COLUMN.
    schema_editor.execute(
        'ALTER TABLE "sprints_task" DROP COLUMN "secondary_domains"',
    )
    schema_editor.execute(
        'ALTER TABLE "sprints_task" DROP COLUMN "domain"',
    )


class Migration(migrations.Migration):

    dependencies = [
        ('sprints', '0016_sprint_retro_call'),
    ]

    operations = [
        migrations.SeparateDatabaseAndState(
            state_operations=[
                migrations.AddField(
                    model_name='task',
                    name='domain',
                    field=models.CharField(
                        choices=_DOMAIN_CHOICES,
                        default='generic',
                        max_length=16,
                    ),
                ),
                migrations.AddField(
                    model_name='task',
                    name='secondary_domains',
                    field=models.JSONField(blank=True, default=list),
                ),
            ],
            database_operations=[
                migrations.RunPython(_add_columns, _drop_columns),
            ],
        ),
    ]
