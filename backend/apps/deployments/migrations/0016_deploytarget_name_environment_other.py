import django.db.models.functions.text
from django.db import migrations, models

NAMES = {'production': 'Production', 'staging': 'Staging', 'feature': 'Feature'}


def name_by_kind(apps, schema_editor):
    DeployTarget = apps.get_model('deployments', 'DeployTarget')
    for target in DeployTarget.objects.all():
        DeployTarget.objects.filter(pk=target.pk).update(name=NAMES.get(target.kind, target.kind.title()))


class Migration(migrations.Migration):

    dependencies = [
        ('deployments', '0015_deploytarget'),
        ('previews', '0011_previewvariable_deploy_target'),
    ]

    operations = [
        migrations.RemoveConstraint(model_name='deploytarget', name='deployments_one_target_per_kind'),
        migrations.AddField(model_name='deploytarget', name='name', field=models.CharField(default='', max_length=63), preserve_default=False),
        migrations.AlterField(
            model_name='deploytarget', name='kind',
            field=models.CharField(choices=[('staging', 'Staging'), ('production', 'Production'), ('feature', 'Feature'), ('other', 'Other')], max_length=16),
        ),
        migrations.AlterField(
            model_name='environment', name='kind',
            field=models.CharField(choices=[('staging', 'Staging'), ('production', 'Production'), ('feature', 'Feature'), ('other', 'Other')], max_length=16),
        ),
        migrations.RunPython(name_by_kind, migrations.RunPython.noop),
        migrations.AddConstraint(
            model_name='deploytarget',
            constraint=models.UniqueConstraint(models.F('setup'), django.db.models.functions.text.Lower('name'), name='deployments_target_name_unique'),
        ),
    ]
