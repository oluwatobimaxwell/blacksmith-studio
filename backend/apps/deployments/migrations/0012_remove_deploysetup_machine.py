from django.db import migrations


class Migration(migrations.Migration):

    dependencies = [('deployments', '0011_deploy_setup_targets_filled')]

    operations = [migrations.RemoveField(model_name='deploysetup', name='machine')]
