from django.db import migrations, models


class Migration(migrations.Migration):
    dependencies = [
        ('sprints', '0083_project_session_history'),
    ]

    operations = [
        migrations.AddField(
            model_name='projectsession',
            name='kind',
            field=models.CharField(choices=[('devops', 'DevOps'), ('code', 'Code')], default='devops', max_length=16),
        ),
        # Every chat so far is Deployments' own, with its DevOps teammate.
        migrations.AddField(
            model_name='projectsession',
            name='agent_slug',
            field=models.CharField(default='yusuf', max_length=64),
            preserve_default=False,
        ),
        migrations.RemoveIndex(model_name='projectsession', name='project_session_history'),
        migrations.AddIndex(
            model_name='projectsession',
            index=models.Index(fields=['project', 'user', 'kind', '-updated_at'], name='project_session_history'),
        ),
    ]
