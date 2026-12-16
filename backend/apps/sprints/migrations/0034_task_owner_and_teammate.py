"""Let a ticket carry an owner and a teammate at once.

The check constraint made the two assignee columns exclusive. A ticket
worked by an agent for a person needs both set, so it goes. Nothing
about the columns changes; only the rule that one of them had to be
empty.
"""

from django.db import migrations


class Migration(migrations.Migration):

    dependencies = [
        ('sprints', '0033_task_created_by_agent_slug'),
    ]

    operations = [
        migrations.RemoveConstraint(
            model_name='task',
            name='task_assignee_user_xor_agent',
        ),
    ]
