"""A preview's database engine and size, whether the host holds it, and
one timestamp for a preview its workspace may no longer have."""

from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ('previews', '0008_preview_plan_withdrawn_at'),
    ]

    operations = [
        migrations.RenameField(
            model_name='previewenvironment',
            old_name='plan_withdrawn_at',
            new_name='withdrawn_at',
        ),
        migrations.AddField(
            model_name='previewenvironment',
            name='database',
            field=models.CharField(choices=[('postgres', 'PostgreSQL')], default='postgres', max_length=20),
        ),
        migrations.AddField(
            model_name='previewenvironment',
            name='database_bytes',
            field=models.BigIntegerField(default=0),
        ),
        migrations.AddField(
            model_name='previewenvironment',
            name='database_full_at',
            field=models.DateTimeField(blank=True, null=True),
        ),
        migrations.AddField(
            model_name='previewenvironment',
            name='held',
            field=models.BooleanField(default=False),
        ),
    ]
