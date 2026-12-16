from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ('ai', '0042_alter_llmusage_kind'),
    ]

    operations = [
        migrations.AddField(
            model_name='call',
            name='credits_settled_at',
            field=models.DateTimeField(blank=True, null=True),
        ),
    ]
