from django.db import migrations


def point_every_kind_at_its_server(apps, schema_editor):
    """The server a project deployed to, as an infrastructure now, takes every kind of its environments."""
    DeploySetup = apps.get_model('deployments', 'DeploySetup')
    for setup in DeploySetup.objects.filter(machine__isnull=False).select_related('machine'):
        target = setup.machine.infrastructure_id
        setup.production_target_id = setup.staging_target_id = setup.feature_target_id = target
        setup.save(update_fields=['production_target', 'staging_target', 'feature_target'])


def take_back(apps, schema_editor):
    DeploySetup = apps.get_model('deployments', 'DeploySetup')
    Machine = apps.get_model('machines', 'Machine')
    for setup in DeploySetup.objects.filter(staging_target__isnull=False):
        setup.machine = Machine.objects.filter(infrastructure_id=setup.staging_target_id).order_by('created_at').first()
        setup.save(update_fields=['machine'])


class Migration(migrations.Migration):

    dependencies = [('deployments', '0010_deploy_setup_targets')]

    operations = [
        migrations.RunPython(point_every_kind_at_its_server, take_back),
    ]
