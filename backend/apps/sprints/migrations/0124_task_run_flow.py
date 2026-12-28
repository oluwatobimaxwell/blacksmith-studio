from django.db import migrations, models


class Migration(migrations.Migration):
    dependencies = [
        ('sprints', '0123_chat_unattended'),
    ]

    operations = [
        migrations.RemoveField(model_name='projectsession', name='unattended'),
        migrations.AddField(
            model_name='taskrun',
            name='flow',
            field=models.JSONField(blank=True, default=dict),
        ),
    ]
