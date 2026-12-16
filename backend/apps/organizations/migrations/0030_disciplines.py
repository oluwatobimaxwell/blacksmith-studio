import django.db.models.deletion
from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ('organizations', '0029_work_roles'),
    ]

    operations = [
        migrations.RemoveConstraint(model_name='customworkrole', name='custom_work_role_key_once_per_workspace'),
        migrations.RemoveConstraint(model_name='hiddenworkrole', name='hidden_work_role_once_per_workspace'),
        migrations.RenameModel(old_name='CustomWorkRole', new_name='CustomDiscipline'),
        migrations.RenameModel(old_name='HiddenWorkRole', new_name='HiddenDiscipline'),
        migrations.AlterField(
            model_name='customdiscipline',
            name='organization',
            field=models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name='custom_disciplines', to='organizations.organization'),
        ),
        migrations.AlterField(
            model_name='hiddendiscipline',
            name='organization',
            field=models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name='hidden_disciplines', to='organizations.organization'),
        ),
        migrations.AddConstraint(
            model_name='customdiscipline',
            constraint=models.UniqueConstraint(fields=('organization', 'key'), name='custom_discipline_key_once_per_workspace'),
        ),
        migrations.AddConstraint(
            model_name='hiddendiscipline',
            constraint=models.UniqueConstraint(fields=('organization', 'key'), name='hidden_discipline_once_per_workspace'),
        ),
    ]
