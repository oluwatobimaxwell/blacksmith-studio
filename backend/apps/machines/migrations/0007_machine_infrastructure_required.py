import django.db.models.deletion
from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ('machines', '0006_machine_infrastructures'),
        ('deployments', '0012_remove_deploysetup_machine'),
    ]

    operations = [
        migrations.AlterField(
            model_name='machine',
            name='infrastructure',
            field=models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name='nodes', to='machines.infrastructure'),
        ),
        migrations.RemoveField(model_name='machine', name='project'),
    ]
