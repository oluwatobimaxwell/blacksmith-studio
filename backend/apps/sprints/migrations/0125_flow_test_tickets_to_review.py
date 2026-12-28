"""Flow tickets left in Test from before Review was its own stage, whose review or CI has not passed on their latest
commit, move to Review, which queues their review (`ReviewStageCatchUp`)."""

from django.db import migrations


def to_review(apps, schema_editor):
    Task = apps.get_model('sprints', 'Task')
    if not Task.objects.filter(status='test', sprint__project__delivery_mode='flow').exists():
        return
    # Flow's own rule and move, as they are when this runs: a fresh database has no ticket in Test and never gets here.
    from apps.sprints.flow.services.review_stage_catch_up import ReviewStageCatchUp

    ReviewStageCatchUp().run()


class Migration(migrations.Migration):
    dependencies = [
        ('sprints', '0124_task_run_flow'),
    ]

    operations = [
        migrations.RunPython(to_review, migrations.RunPython.noop),
    ]
