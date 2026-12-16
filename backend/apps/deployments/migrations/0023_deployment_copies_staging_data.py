from django.db import migrations, models


class Migration(migrations.Migration):
    dependencies = [('deployments', '0022_port_assignments')]

    operations = [
        migrations.AddField(model_name='deployment', name='copies_staging_data', field=models.BooleanField(default=False)),
    ]
