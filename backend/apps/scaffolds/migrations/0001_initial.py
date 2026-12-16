import uuid

import django.db.models.deletion
from django.db import migrations, models

from utils.adopt_model import AdoptModel


class Migration(migrations.Migration):
    initial = True

    dependencies = [('projects', '0086_generated_by_agent_no_default')]

    operations = [
        AdoptModel(
            name='ProjectScaffold',
            fields=[
                ('id', models.UUIDField(default=uuid.uuid4, editable=False, primary_key=True, serialize=False)),
                ('created_at', models.DateTimeField(auto_now_add=True)),
                ('updated_at', models.DateTimeField(auto_now=True)),
                ('backend_framework', models.CharField(blank=True, default='', max_length=16)),
                ('frontend_framework', models.CharField(blank=True, default='', max_length=16)),
                ('scaffold_state', models.CharField(
                    choices=[
                        ('awaiting-repo', 'Awaiting a repository'), ('pending', 'Writing the scaffold'),
                        ('ready', 'Scaffold pushed'), ('failed', 'Scaffold failed'),
                    ],
                    default='pending', max_length=16,
                )),
                ('scaffold_error', models.TextField(blank=True, default='')),
                ('project_type', models.CharField(max_length=16)),
                ('project', models.OneToOneField(
                    on_delete=django.db.models.deletion.CASCADE, related_name='scaffold', to='projects.project',
                )),
            ],
            options={'db_table': 'blueprints_projectscaffold', 'ordering': ['-created_at']},
        ),
    ]
