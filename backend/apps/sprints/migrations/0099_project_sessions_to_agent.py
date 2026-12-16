"""Every chat with no ticket becomes the agent's: the one chat that follows the person around the app, which the code,
DevOps, Docs and Security chats were folded into. Their turns, branches and teammates stay as they were."""

from django.db import migrations


def to_agent(apps, schema_editor):
    apps.get_model('sprints', 'ProjectSession').objects.exclude(kind='agent').update(kind='agent')


class Migration(migrations.Migration):

    dependencies = [
        ('sprints', '0098_project_session_agent'),
    ]

    operations = [
        migrations.RunPython(to_agent, migrations.RunPython.noop),
    ]
