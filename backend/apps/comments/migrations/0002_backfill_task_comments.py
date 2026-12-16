"""Copy every `TaskComment` row into the new `Comment` table so the
existing task threads keep working after the cutover.

Idempotent — reruns skip rows whose `id` already exists as a Comment.
The reverse migration drops every copied row so a downgrade path stays
clean while both models still exist. Once `TaskComment` is retired the
reverse becomes a no-op (`migrations.RunPython.noop`).
"""

from django.db import migrations


def _copy_task_comments(apps, schema_editor):
    TaskComment = apps.get_model('sprints', 'TaskComment')
    Comment = apps.get_model('comments', 'Comment')
    ContentType = apps.get_model('contenttypes', 'ContentType')
    Task = apps.get_model('sprints', 'Task')

    task_ct = ContentType.objects.get_for_model(Task)

    existing_ids = set(
        Comment.objects.filter(subject_type=task_ct).values_list('id', flat=True),
    )

    rows_to_create = []
    for tc in TaskComment.objects.all().iterator():
        if tc.id in existing_ids:
            continue
        rows_to_create.append(Comment(
            id=tc.id,
            subject_type=task_ct,
            subject_id=tc.task_id,
            body=tc.body,
            author_user_id=tc.author_user_id,
            author_agent_slug=tc.author_agent_slug,
            deleted_at=tc.deleted_at,
            edited_at=tc.edited_at,
            created_at=tc.created_at,
            updated_at=tc.updated_at,
        ))

    # Chunked bulk create so a large task-comment table doesn't spike
    # memory during the copy.
    for chunk_start in range(0, len(rows_to_create), 500):
        chunk = rows_to_create[chunk_start:chunk_start + 500]
        Comment.objects.bulk_create(chunk, batch_size=500)


def _drop_copied_comments(apps, schema_editor):
    Comment = apps.get_model('comments', 'Comment')
    ContentType = apps.get_model('contenttypes', 'ContentType')
    Task = apps.get_model('sprints', 'Task')

    task_ct = ContentType.objects.get_for_model(Task)
    Comment.objects.filter(subject_type=task_ct).delete()


class Migration(migrations.Migration):

    dependencies = [
        ('comments', '0001_initial'),
        ('sprints', '0001_initial'),
        ('contenttypes', '0002_remove_content_type_name'),
    ]

    operations = [
        migrations.RunPython(_copy_task_comments, _drop_copied_comments),
    ]
