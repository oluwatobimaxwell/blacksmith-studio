"""Give setup its steps back.

`0035` retired `install-app` along with the reviewer-workflow steps,
on the reasoning that the App install had become a settings-side
check. It had — spread across a banner, a settings CTA, a checklist,
and the project switcher, none of which is a place you finish
something.

`install-app` returns, and `build-sandbox` joins it: the first
codebase study now runs where the reader can watch it, ahead of the
EM conversation, so the EM's first plan is written against a repo it
has actually read.

Choices-only. No rows move: every existing project sits on a step
that survives, and the create wizard starts new ones on `install-app`
through the serializer.
"""

from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ('projects', '0056_alter_project_specialization_and_more'),
    ]

    operations = [
        migrations.AlterField(
            model_name='project',
            name='setup_step',
            field=models.CharField(
                choices=[
                    ('connect-github', 'Connect GitHub'),
                    ('pick-source', 'Pick source'),
                    ('install-app', 'Install the App'),
                    ('build-sandbox', 'Build the Code Sandbox'),
                    ('em-conversation', 'EM conversation'),
                    ('plan-preview', 'Plan preview'),
                ],
                default='connect-github',
                max_length=32,
            ),
        ),
    ]
