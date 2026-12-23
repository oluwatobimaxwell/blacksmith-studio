from django.db import migrations

CLOSED = ('done', 'cancelled')


def end_urgency(apps, schema_editor):
    apps.get_model('sprints', 'Task').objects.filter(expedite=True, status__in=CLOSED).update(expedite=False)


class Migration(migrations.Migration):
    dependencies = [('sprints', '0111_task_message_brief')]

    operations = [migrations.RunPython(end_urgency, migrations.RunPython.noop)]
