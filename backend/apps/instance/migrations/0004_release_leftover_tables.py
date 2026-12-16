"""Frees the tables of apps this version no longer holds, so their rows never stop one of ours from being deleted."""

from django.db import migrations


def release(apps, schema_editor):
    from apps.instance.services.leftover_tables import LeftoverTables

    LeftoverTables().release()


class Migration(migrations.Migration):
    dependencies = [('instance', '0003_instancesettings_owner_and_more')]

    operations = [migrations.RunPython(release, migrations.RunPython.noop)]
