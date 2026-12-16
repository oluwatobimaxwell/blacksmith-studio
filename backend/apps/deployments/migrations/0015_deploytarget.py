import uuid

import django.db.models.deletion
from django.db import migrations, models

FIELDS = {'production': 'production_target', 'staging': 'staging_target', 'feature': 'feature_target'}


def targets_from_fields(apps, schema_editor):
    DeploySetup = apps.get_model('deployments', 'DeploySetup')
    DeployTarget = apps.get_model('deployments', 'DeployTarget')
    for setup in DeploySetup.objects.all():
        for kind, field in FIELDS.items():
            infrastructure_id = getattr(setup, f'{field}_id')
            if infrastructure_id:
                DeployTarget.objects.create(setup=setup, kind=kind, infrastructure_id=infrastructure_id)


def fields_from_targets(apps, schema_editor):
    DeployTarget = apps.get_model('deployments', 'DeployTarget')
    DeploySetup = apps.get_model('deployments', 'DeploySetup')
    for target in DeployTarget.objects.all():
        DeploySetup.objects.filter(pk=target.setup_id).update(**{f'{FIELDS[target.kind]}_id': target.infrastructure_id})


class Migration(migrations.Migration):

    dependencies = [
        ('deployments', '0014_servercommand_service_serviceplacement'),
        ('machines', '0009_infrastructure_main'),
    ]

    operations = [
        migrations.CreateModel(
            name='DeployTarget',
            fields=[
                ('id', models.UUIDField(default=uuid.uuid4, editable=False, primary_key=True, serialize=False)),
                ('created_at', models.DateTimeField(auto_now_add=True)),
                ('updated_at', models.DateTimeField(auto_now=True)),
                ('kind', models.CharField(choices=[('staging', 'Staging'), ('production', 'Production'), ('feature', 'Feature')], max_length=16)),
                ('overrides', models.JSONField(blank=True, default=dict)),
                ('infrastructure', models.ForeignKey(blank=True, null=True, on_delete=django.db.models.deletion.SET_NULL, related_name='targets', to='machines.infrastructure')),
                ('setup', models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name='targets', to='deployments.deploysetup')),
            ],
            options={'ordering': ['created_at']},
        ),
        migrations.AddConstraint(
            model_name='deploytarget',
            constraint=models.UniqueConstraint(fields=('setup', 'kind'), name='deployments_one_target_per_kind'),
        ),
        migrations.RunPython(targets_from_fields, fields_from_targets),
        migrations.RemoveField(model_name='deploysetup', name='production_target'),
        migrations.RemoveField(model_name='deploysetup', name='staging_target'),
        migrations.RemoveField(model_name='deploysetup', name='feature_target'),
    ]
