"""Once, on upgrade: the tickets the retries the stage queues replaced would still have moved on wait in the queue of
the stage they were owed (`StageQueueBackfill`)."""

from django.db import migrations


def backfill(apps, schema_editor):
    # The live service, so the old retries' rules are read as the app reads them; it runs once, on this upgrade.
    from apps.sprints.flow.services.stage_queue_backfill import StageQueueBackfill

    StageQueueBackfill().run()


class Migration(migrations.Migration):
    dependencies = [
        ('sprints', '0128_stage_queue'),
    ]

    operations = [
        migrations.RunPython(backfill, migrations.RunPython.noop),
    ]
