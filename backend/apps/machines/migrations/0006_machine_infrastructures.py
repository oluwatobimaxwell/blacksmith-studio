from django.db import migrations


def give_each_its_own(apps, schema_editor):
    """Every machine becomes the only node, and manager, of an infrastructure with its name and whose it was."""
    Machine = apps.get_model('machines', 'Machine')
    Infrastructure = apps.get_model('machines', 'Infrastructure')
    for machine in Machine.objects.filter(infrastructure__isnull=True):
        machine.infrastructure = Infrastructure.objects.create(
            organization_id=machine.organization_id, project_id=machine.project_id, name=machine.name,
            created_by_id=machine.created_by_id,
        )
        machine.role = 'manager'
        machine.save(update_fields=['infrastructure', 'role'])


def take_back(apps, schema_editor):
    Machine = apps.get_model('machines', 'Machine')
    for machine in Machine.objects.select_related('infrastructure'):
        machine.project_id = machine.infrastructure.project_id
        machine.save(update_fields=['project'])


class Migration(migrations.Migration):

    dependencies = [('machines', '0005_infrastructure')]

    operations = [migrations.RunPython(give_each_its_own, take_back)]
