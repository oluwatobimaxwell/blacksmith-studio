"""Rename `Project.arc_completed_at` to `planning_completed_at`.

The field was always an "initial planning has run" idempotency marker;
now that the arc is per-member and no longer written by the planning
job, the old name is misleading. Pure rename — data is preserved.
"""

from django.db import migrations


class Migration(migrations.Migration):

    dependencies = [
        ('projects', '0044_projectarc_per_member'),
    ]

    operations = [
        migrations.RenameField(
            model_name='project',
            old_name='arc_completed_at',
            new_name='planning_completed_at',
        ),
    ]
