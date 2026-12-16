"""The ticket's work flow became a chat: writing runs are turns, the
review and checks steps go, and so do the coordinator's messages. QA
runs stay: the QA engineer still writes test cases, when asked."""

from django.db import migrations

WRITING = ('implement', 'fixes')
FLOW_ONLY = ('review', 'checks')


def forwards(apps, schema_editor):
    TaskRun = apps.get_model('sprints', 'TaskRun')
    TaskMessage = apps.get_model('sprints', 'TaskMessage')
    TaskRun.objects.filter(kind__in=FLOW_ONLY).delete()
    TaskRun.objects.filter(kind__in=WRITING).update(kind='turn')
    TaskMessage.objects.exclude(author_agent_slug='').delete()


class Migration(migrations.Migration):

    dependencies = [
        ('sprints', '0068_return_early_started_road_sprints'),
    ]

    operations = [
        migrations.RunPython(forwards, migrations.RunPython.noop),
    ]
