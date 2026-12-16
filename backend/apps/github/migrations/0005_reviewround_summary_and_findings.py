from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ('github', '0004_review_round_result'),
    ]

    operations = [
        migrations.AddField(
            model_name='reviewround',
            name='summary_text',
            field=models.TextField(blank=True, default=''),
        ),
        migrations.AddField(
            model_name='reviewround',
            name='findings',
            field=models.JSONField(blank=True, default=list),
        ),
    ]
