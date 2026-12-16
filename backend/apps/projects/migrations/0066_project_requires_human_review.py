"""Whether a teammate's work waits for its owner before it closes.

Defaults on, including for every project that already exists: the
setting arrives after the tickets do, and turning it off is the
deliberate half of the decision.
"""

from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ('projects', '0065_projectcodebasesnapshot_branch'),
    ]

    operations = [
        migrations.AddField(
            model_name='project',
            name='requires_human_review',
            field=models.BooleanField(default=True),
        ),
    ]
