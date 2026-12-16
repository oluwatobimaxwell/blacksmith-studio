"""Scope `ProjectArc` per member.

The arc becomes a personal-growth artifact keyed to (project, user)
instead of the project alone. Existing rows were effectively the
owner's arc on single-user projects, so they backfill to
`project.user`. Order: add nullable `user` -> backfill -> drop the
project-only constraint/index -> make `user` non-null -> add the
per-member constraint/index.
"""

from django.conf import settings
from django.db import migrations, models
import django.db.models.deletion


def backfill_arc_user(apps, schema_editor):
    ProjectArc = apps.get_model('projects', 'ProjectArc')
    for arc in ProjectArc.objects.select_related('project').all().iterator():
        arc.user_id = arc.project.user_id
        arc.save(update_fields=['user'])


def noop_reverse(apps, schema_editor):
    pass


class Migration(migrations.Migration):

    dependencies = [
        migrations.swappable_dependency(settings.AUTH_USER_MODEL),
        ('projects', '0043_backfill_note_authors'),
    ]

    operations = [
        migrations.AddField(
            model_name='projectarc',
            name='user',
            field=models.ForeignKey(
                null=True,
                on_delete=django.db.models.deletion.CASCADE,
                related_name='project_arcs',
                to=settings.AUTH_USER_MODEL,
            ),
        ),
        migrations.RunPython(backfill_arc_user, noop_reverse),
        migrations.RemoveConstraint(
            model_name='projectarc',
            name='unique_arc_version_per_project',
        ),
        migrations.RemoveIndex(
            model_name='projectarc',
            name='projects_pr_project_473dd7_idx',
        ),
        migrations.AlterField(
            model_name='projectarc',
            name='user',
            field=models.ForeignKey(
                on_delete=django.db.models.deletion.CASCADE,
                related_name='project_arcs',
                to=settings.AUTH_USER_MODEL,
            ),
        ),
        migrations.AddConstraint(
            model_name='projectarc',
            constraint=models.UniqueConstraint(
                fields=('project', 'user', 'version'),
                name='unique_arc_version_per_project_member',
            ),
        ),
        migrations.AddIndex(
            model_name='projectarc',
            index=models.Index(
                fields=['project', 'user', '-version'],
                name='projects_arc_proj_user_ver_idx',
            ),
        ),
    ]
