import secrets

from django.db import migrations, models


def _backfill_tokens(apps, schema_editor):
    Project = apps.get_model('projects', 'Project')
    for project in Project.objects.filter(api_token=''):
        project.api_token = secrets.token_urlsafe(32)
        project.save(update_fields=['api_token'])


def _clear_tokens(apps, schema_editor):
    Project = apps.get_model('projects', 'Project')
    Project.objects.update(api_token='')


class Migration(migrations.Migration):

    dependencies = [
        ('projects', '0007_projectdocument_last_read_at_and_more'),
    ]

    operations = [
        migrations.AddField(
            model_name='project',
            name='api_token',
            field=models.CharField(blank=True, default='', max_length=64),
        ),
        migrations.RunPython(_backfill_tokens, _clear_tokens),
        migrations.AlterField(
            model_name='project',
            name='api_token',
            field=models.CharField(db_index=True, max_length=64, unique=True),
        ),
    ]
