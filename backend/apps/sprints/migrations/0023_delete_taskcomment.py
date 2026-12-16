from django.db import migrations


class Migration(migrations.Migration):
    """Drop the retired `TaskComment` table.

    Comes after `comments.0002_backfill_task_comments` so a fresh
    install still copies existing rows into the new `Comment` model
    before this migration removes the source table.
    """

    dependencies = [
        ('sprints', '0022_alter_sprint_brief_set_by_agent_and_more'),
        ('comments', '0002_backfill_task_comments'),
    ]

    operations = [
        migrations.DeleteModel(name='TaskComment'),
    ]
