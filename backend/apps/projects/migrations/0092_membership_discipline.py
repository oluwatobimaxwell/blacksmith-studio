from django.db import migrations


class Migration(migrations.Migration):

    dependencies = [
        ('projects', '0091_membership_role'),
    ]

    operations = [
        migrations.RenameField(model_name='projectmembership', old_name='role', new_name='discipline'),
    ]
