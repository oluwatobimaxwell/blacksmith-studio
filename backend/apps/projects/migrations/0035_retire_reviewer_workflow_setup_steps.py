"""Retire the reviewer-workflow install ceremony.

The PR reviewer used to run as a GitHub Action inside the
apprentice's repo, so setup included `install-app`, `configure-repo`
(commits the workflow YAML), and `verify` (probes for the workflow +
secret). The reviewer now runs backend-side and posts under the App
installation token, so none of those steps are meaningful anymore.

Migration order of ops (matters — do the data fix BEFORE dropping
the enum options, so the field still accepts the old values while
we rewrite rows):

  1. Fast-forward any project currently on one of the removed
     steps to `em-conversation` (the next surviving step). Nothing
     is lost — the apprentice loses at most an already-obsolete
     wizard panel.
  2. Drop the `workflow_present` / `secret_present` /
     `integration_checked_at` fields — cache of the workflow probe
     that no longer runs.
  3. Alter the `setup_step` field's choices to the shrunken set.
"""

from django.db import migrations, models


REMOVED_STEPS = ('install-app', 'configure-repo', 'verify')


def fast_forward_removed_steps(apps, schema_editor):
    Project = apps.get_model('projects', 'Project')
    Project.objects.filter(setup_step__in=REMOVED_STEPS).update(
        setup_step='em-conversation',
    )


def reverse_fast_forward_noop(apps, schema_editor):
    # No inverse — the exact prior step per project isn't
    # recoverable, and the apprentice-facing effect of running the
    # inverse would be to send them back into a wizard step that
    # doesn't exist in the FE.
    pass


class Migration(migrations.Migration):

    dependencies = [
        ('projects', '0034_project_organization_required'),
    ]

    operations = [
        migrations.RunPython(
            fast_forward_removed_steps,
            reverse_fast_forward_noop,
        ),
        migrations.RemoveField(
            model_name='project',
            name='workflow_present',
        ),
        migrations.RemoveField(
            model_name='project',
            name='secret_present',
        ),
        migrations.RemoveField(
            model_name='project',
            name='integration_checked_at',
        ),
        migrations.AlterField(
            model_name='project',
            name='setup_step',
            field=models.CharField(
                choices=[
                    ('connect-github', 'Connect GitHub'),
                    ('pick-source', 'Pick source'),
                    ('em-conversation', 'EM conversation'),
                    ('plan-preview', 'Plan preview'),
                ],
                default='connect-github',
                max_length=32,
            ),
        ),
    ]
