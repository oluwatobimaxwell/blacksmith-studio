"""Retire `Task.archived_at` in favour of the `cancelled` status.

A task had two independent ways to be off the board — a status and a
timestamp — and the two surfaces that read them didn't agree. The
board hid `archived_at IS NOT NULL` *and* `draft`/`cancelled`; the
set-aside drawer showed `archived_at IS NOT NULL` *or* `cancelled`.
Those are not complements, so a draft that was never archived belonged
to neither: invisible on the board, absent from the drawer, and
unreachable from any screen.

`cancelled` already meant "work we put down". Archiving was a second
word for it, so the rows it marked become cancelled and the column
goes.

The two are not quite synonyms in one direction: archiving was only
ever applied to drafts (rejected kickoff proposals and the original
half of a `split_task`), and it is those rows that move. Nothing else
carried the stamp — the service refused it past `draft`.

Not reversible in the honest sense. Restoring the column is easy;
knowing which of the cancelled rows were once archived is not, because
after this they are indistinguishable from work cancelled the ordinary
way. `reverse` re-adds the column empty rather than claiming
otherwise.
"""

from __future__ import annotations

from django.db import migrations, models


def archived_to_cancelled(apps, schema_editor):
    Task = apps.get_model('sprints', 'Task')
    Task.objects.filter(archived_at__isnull=False).exclude(
        status='cancelled',
    ).update(status='cancelled')


def noop(apps, schema_editor):
    """The column comes back empty. See the module docstring."""


class Migration(migrations.Migration):

    dependencies = [
        ('sprints', '0024_alter_task_status'),
    ]

    operations = [
        migrations.RunPython(archived_to_cancelled, noop),
        migrations.RemoveField(model_name='task', name='archived_at'),
    ]
