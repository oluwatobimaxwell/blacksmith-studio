"""Send back the blueprint sprints the morning sweep started too early.

Until the road opened one stop at a time, the 07:00 sweep started every
planned sprint whose date had come, so a blueprint project could find its
next sprint running while the road was still on the one before. That
sprint is active and locked at once. Each one goes back to planned, its
start cleared, so it starts again when the road reaches it. Only where no
ticket has moved past To do: nobody loses work in progress.

Uses the live models on purpose, as the lock is the road map's own rule,
and returns before touching them when there is nothing active, so a fresh
database, a test one included, never reaches them.
"""

from __future__ import annotations

from django.db import migrations


def return_early_started(apps, schema_editor) -> None:
    if not apps.get_model('sprints', 'Sprint').objects.filter(status='active').exists():
        return
    from apps.sprints.models import Sprint, SprintStatus, TaskStatus

    untouched = (TaskStatus.DRAFT, TaskStatus.TODO, TaskStatus.CANCELLED)
    for sprint in Sprint.objects.filter(status=SprintStatus.ACTIVE).select_related('project'):
        if not sprint.project.is_blueprint_project or not sprint.is_locked:
            continue
        if sprint.tasks.exclude(status__in=untouched).exists():
            continue
        Sprint.objects.filter(pk=sprint.pk).update(status=SprintStatus.PLANNED, started_at=None)


class Migration(migrations.Migration):
    dependencies = [
        ('sprints', '0067_task_unlocked_early'),
    ]

    operations = [
        migrations.RunPython(return_early_started, migrations.RunPython.noop),
    ]
