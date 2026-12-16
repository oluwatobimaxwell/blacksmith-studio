from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ('sprints', '0097_project_session_security'),
    ]

    operations = [
        migrations.AlterField(
            model_name='projectsession',
            name='kind',
            field=models.CharField(choices=[('devops', 'DevOps'), ('code', 'Code'), ('docs', 'Docs'), ('security', 'Security'), ('agent', 'Agent')], default='agent', max_length=16),
        ),
    ]
