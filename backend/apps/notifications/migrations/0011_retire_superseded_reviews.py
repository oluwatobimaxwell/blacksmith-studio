"""Mark superseded review rounds read, keeping the newest per reader and
task. Review subjects are `<task_id>:<commit_sha>`."""

from django.db import migrations
from django.utils import timezone


def retire_superseded_reviews(apps, schema_editor):
    NotificationReceipt = apps.get_model('notifications', 'NotificationReceipt')

    seen: set[tuple] = set()
    superseded: list = []
    rows = (
        NotificationReceipt.objects
        .filter(event_kind='pr_review_completed')
        .order_by('-created_at')
        .values_list('pk', 'user_id', 'subject_id', 'read_at')
    )
    for pk, user_id, subject_id, read_at in rows.iterator():
        key = (user_id, subject_id.split(':', 1)[0])
        if key not in seen:
            seen.add(key)
            continue
        if read_at is None:
            superseded.append(pk)
    NotificationReceipt.objects.filter(pk__in=superseded).update(
        read_at=timezone.now(),
    )


class Migration(migrations.Migration):
    dependencies = [
        ('notifications', '0010_alter_notificationreceipt_event_kind'),
    ]

    operations = [
        migrations.RunPython(retire_superseded_reviews, migrations.RunPython.noop),
    ]
