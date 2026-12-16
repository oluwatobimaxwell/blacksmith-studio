import django.db.models.deletion
from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ('deployments', '0009_terminal_session'),
        ('machines', '0006_machine_infrastructures'),
    ]

    operations = [
        migrations.AddField(
            model_name='deploysetup',
            name='production_target',
            field=models.ForeignKey(blank=True, null=True, on_delete=django.db.models.deletion.SET_NULL, related_name='+', to='machines.infrastructure'),
        ),
        migrations.AddField(
            model_name='deploysetup',
            name='staging_target',
            field=models.ForeignKey(blank=True, null=True, on_delete=django.db.models.deletion.SET_NULL, related_name='+', to='machines.infrastructure'),
        ),
        migrations.AddField(
            model_name='deploysetup',
            name='feature_target',
            field=models.ForeignKey(blank=True, null=True, on_delete=django.db.models.deletion.SET_NULL, related_name='+', to='machines.infrastructure'),
        ),
    ]
