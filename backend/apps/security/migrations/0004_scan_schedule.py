"""Scans on a push and on a clock are set apart: `code_scans_on` becomes `scan_on_push` and a `schedule`."""

from django.db import migrations, models


def carry_over(apps, schema_editor):
    """Scans that were off stay off on both; those that were on scan on pushes and every night, as before."""
    SecuritySettings = apps.get_model('security', 'SecuritySettings')
    SecuritySettings.objects.filter(code_scans_on=False).update(scan_on_push=False, schedule='off')


def carry_back(apps, schema_editor):
    SecuritySettings = apps.get_model('security', 'SecuritySettings')
    SecuritySettings.objects.filter(scan_on_push=False, schedule='off').update(code_scans_on=False)


class Migration(migrations.Migration):

    dependencies = [
        ('security', '0003_finding_kinds_config_infrastructure'),
    ]

    operations = [
        migrations.AddField(
            model_name='securitysettings',
            name='scan_on_push',
            field=models.BooleanField(default=True),
        ),
        migrations.AddField(
            model_name='securitysettings',
            name='schedule',
            field=models.CharField(
                choices=[('daily', 'Every night'), ('weekly', 'Once a week'), ('off', 'Never')], default='daily', max_length=16,
            ),
        ),
        migrations.RunPython(carry_over, carry_back),
        migrations.RemoveField(
            model_name='securitysettings',
            name='code_scans_on',
        ),
    ]
