import uuid

import django.db.models.deletion
from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ('deployments', '0012_remove_deploysetup_machine'),
        ('machines', '0007_machine_infrastructure_required'),
    ]

    operations = [
        migrations.CreateModel(
            name='LeftEnvironment',
            fields=[
                ('id', models.UUIDField(default=uuid.uuid4, editable=False, primary_key=True, serialize=False)),
                ('created_at', models.DateTimeField(auto_now_add=True)),
                ('updated_at', models.DateTimeField(auto_now=True)),
                ('name', models.CharField(max_length=63)),
                ('machine', models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name='left_environments', to='machines.machine')),
            ],
            options={
                'ordering': ['created_at'],
                'constraints': [models.UniqueConstraint(fields=('machine', 'name'), name='deployments_left_once_per_server')],
            },
        ),
    ]
