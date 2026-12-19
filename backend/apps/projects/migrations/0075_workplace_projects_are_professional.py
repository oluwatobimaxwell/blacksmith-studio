from django.db import migrations


def make_workplace_projects_professional(apps, schema_editor):
    Project = apps.get_model('projects', 'Project')
    Project.objects.filter(
        organization__kind__in=('team', 'hiring'),
    ).exclude(mode='professional').update(mode='professional')


class Migration(migrations.Migration):
    dependencies = [
        ('projects', '0074_project_is_managed'),
        # It reads the workspace's kind, which organizations 0021 brings back.
        ('organizations', '0021_organization_kind'),
    ]

    operations = [
        migrations.RunPython(make_workplace_projects_professional, migrations.RunPython.noop),
    ]
