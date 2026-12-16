"""Give a project a mode — apprenticeship, or the job.

Squashed from the four migrations that got here: the walkthrough
setting this replaces was added, re-defaulted, read from, and dropped
without ever leaving this branch, so there is no deployed column to
migrate off and no data to preserve. What the table actually needs is
one new column."""

from __future__ import annotations

from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ('projects', '0061_repair_synthesised_embeddings'),
    ]

    operations = [
        migrations.AddField(
            model_name='project',
            name='mode',
            field=models.CharField(
                choices=[
                    ('apprenticeship', 'Apprenticeship'),
                    ('professional', 'Professional'),
                ],
                default='apprenticeship',
                max_length=16,
            ),
        ),
    ]
