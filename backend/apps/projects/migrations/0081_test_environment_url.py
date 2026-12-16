from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ('projects', '0080_design_review'),
    ]

    operations = [
        migrations.AddField(
            model_name='project',
            name='test_environment_url',
            field=models.URLField(blank=True, default='', max_length=500),
        ),
    ]
