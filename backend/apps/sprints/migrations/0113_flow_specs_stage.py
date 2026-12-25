"""Flow's Design stage is called Specs: the tickets in it and their status history move with it."""

from django.db import migrations, models


def rename_status(apps, old: str, new: str) -> None:
    Task = apps.get_model('sprints', 'Task')
    TaskStatusChange = apps.get_model('sprints', 'TaskStatusChange')
    Task.objects.filter(status=old).update(status=new)
    TaskStatusChange.objects.filter(from_status=old).update(from_status=new)
    TaskStatusChange.objects.filter(to_status=old).update(to_status=new)


def forwards(apps, schema_editor) -> None:
    rename_status(apps, 'design', 'specs')


def backwards(apps, schema_editor) -> None:
    rename_status(apps, 'specs', 'design')


class Migration(migrations.Migration):
    dependencies = [
        ('sprints', '0112_closed_tickets_not_urgent'),
    ]

    operations = [
        migrations.RenameField(
            model_name='flowsettings',
            old_name='design_limit',
            new_name='specs_limit',
        ),
        migrations.AlterField(
            model_name='task',
            name='status',
            field=models.CharField(
                choices=[
                    ('draft', 'Draft'),
                    ('todo', 'To do'),
                    ('in_progress', 'In progress'),
                    ('in_review', 'In review'),
                    ('walkthrough', 'Walkthrough'),
                    ('qa', 'QA'),
                    ('design_review', 'Design review'),
                    ('blocked', 'Blocked'),
                    ('done', 'Done'),
                    ('cancelled', 'Cancelled'),
                    ('backlog', 'Backlog'),
                    ('plan', 'Plan'),
                    ('specs', 'Specs'),
                    ('build', 'Build'),
                    ('test', 'Test'),
                    ('deploy', 'Deploy'),
                    ('maintain', 'Maintain'),
                ],
                default='todo',
                max_length=16,
            ),
        ),
        migrations.AlterField(
            model_name='taskstatuschange',
            name='from_status',
            field=models.CharField(
                blank=True,
                choices=[
                    ('draft', 'Draft'),
                    ('todo', 'To do'),
                    ('in_progress', 'In progress'),
                    ('in_review', 'In review'),
                    ('walkthrough', 'Walkthrough'),
                    ('qa', 'QA'),
                    ('design_review', 'Design review'),
                    ('blocked', 'Blocked'),
                    ('done', 'Done'),
                    ('cancelled', 'Cancelled'),
                    ('backlog', 'Backlog'),
                    ('plan', 'Plan'),
                    ('specs', 'Specs'),
                    ('build', 'Build'),
                    ('test', 'Test'),
                    ('deploy', 'Deploy'),
                    ('maintain', 'Maintain'),
                ],
                default='',
                max_length=16,
            ),
        ),
        migrations.AlterField(
            model_name='taskstatuschange',
            name='to_status',
            field=models.CharField(
                choices=[
                    ('draft', 'Draft'),
                    ('todo', 'To do'),
                    ('in_progress', 'In progress'),
                    ('in_review', 'In review'),
                    ('walkthrough', 'Walkthrough'),
                    ('qa', 'QA'),
                    ('design_review', 'Design review'),
                    ('blocked', 'Blocked'),
                    ('done', 'Done'),
                    ('cancelled', 'Cancelled'),
                    ('backlog', 'Backlog'),
                    ('plan', 'Plan'),
                    ('specs', 'Specs'),
                    ('build', 'Build'),
                    ('test', 'Test'),
                    ('deploy', 'Deploy'),
                    ('maintain', 'Maintain'),
                ],
                max_length=16,
            ),
        ),
        migrations.RunPython(forwards, backwards),
    ]
