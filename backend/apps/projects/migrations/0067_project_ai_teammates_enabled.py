"""Whether agents may be put on tickets on this project.

Off for every project that already exists, including professional
ones. Letting an agent write into somebody's repository is a decision
they make, not one a migration makes for them.
"""

from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ('projects', '0066_project_requires_human_review'),
    ]

    operations = [
        migrations.AddField(
            model_name='project',
            name='ai_teammates_enabled',
            field=models.BooleanField(default=False),
        ),
    ]
