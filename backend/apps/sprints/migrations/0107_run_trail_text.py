from django.db import migrations, models


def fill(apps, schema_editor):
    from apps.sprints.services.task_work.visible_trail_text import VisibleTrailText

    TaskRunTrail = apps.get_model('sprints', 'TaskRunTrail')
    batch = []
    for trail in TaskRunTrail.objects.only('pk', 'steps').iterator(chunk_size=200):
        trail.text = VisibleTrailText.of(trail.steps)
        batch.append(trail)
        if len(batch) == 200:
            TaskRunTrail.objects.bulk_update(batch, ['text'])
            batch = []
    TaskRunTrail.objects.bulk_update(batch, ['text'])


class Migration(migrations.Migration):
    dependencies = [('sprints', '0106_session_apps')]

    operations = [
        migrations.AddField(
            model_name='taskruntrail',
            name='text',
            field=models.TextField(blank=True, default=''),
        ),
        migrations.RunPython(fill, migrations.RunPython.noop),
    ]
