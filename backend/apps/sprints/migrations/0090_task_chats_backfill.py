"""Every ticket that has been chatted on gets the one chat it had: owned by whoever wrote its first message, its
transcript where it was, and its messages and turns put in it."""

from django.db import migrations


def backfill(apps, schema_editor):
    Task = apps.get_model('sprints', 'Task')
    TaskChat = apps.get_model('sprints', 'TaskChat')
    TaskMessage = apps.get_model('sprints', 'TaskMessage')
    TaskRun = apps.get_model('sprints', 'TaskRun')

    chatted = set(TaskMessage.objects.filter(task__isnull=False).values_list('task_id', flat=True))
    chatted |= set(TaskRun.objects.filter(task__isnull=False).values_list('task_id', flat=True))
    for task in Task.objects.filter(pk__in=chatted):
        first = TaskMessage.objects.filter(task=task, author__isnull=False).order_by('created_at').first()
        opened = TaskRun.objects.filter(task=task).order_by('created_at').first()
        owner_id = first.author_id if first else task.assignee_user_id
        chat = TaskChat.objects.create(task=task, owner_id=owner_id, session_key=str(task.pk))
        started = min(each.created_at for each in (first, opened) if each is not None)
        TaskChat.objects.filter(pk=chat.pk).update(created_at=started)
        TaskMessage.objects.filter(task=task).update(chat=chat)
        TaskRun.objects.filter(task=task).update(chat=chat)


class Migration(migrations.Migration):
    dependencies = [('sprints', '0089_task_chats')]

    operations = [migrations.RunPython(backfill, migrations.RunPython.noop)]
