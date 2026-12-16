"""Add every active project member to their project's channels.

Channels became shared team space for multi-user projects. Members
assigned before that change (or during the rollout window) never got
a `ConversationParticipant` row on the project channels, so the
conversation queryset hid the channels from them. Backfill the rows
idempotently.
"""

from django.db import migrations


def backfill_channel_memberships(apps, schema_editor):
    Conversation = apps.get_model('ai', 'Conversation')
    ConversationParticipant = apps.get_model('ai', 'ConversationParticipant')
    ProjectMembership = apps.get_model('projects', 'ProjectMembership')

    channels = (
        Conversation.objects
        .filter(kind='channel', project__isnull=False)
        .values('id', 'project_id')
    )
    channels_by_project: dict = {}
    for row in channels:
        channels_by_project.setdefault(row['project_id'], []).append(row['id'])

    if not channels_by_project:
        return

    existing = set(
        ConversationParticipant.objects
        .filter(user__isnull=False)
        .values_list('conversation_id', 'user_id')
    )

    memberships = (
        ProjectMembership.objects
        .filter(removed_at__isnull=True, project_id__in=channels_by_project.keys())
        .values('project_id', 'user_id')
    )

    to_create = []
    for m in memberships:
        for channel_id in channels_by_project.get(m['project_id'], []):
            if (channel_id, m['user_id']) in existing:
                continue
            to_create.append(
                ConversationParticipant(
                    conversation_id=channel_id,
                    user_id=m['user_id'],
                    role_in_convo='member',
                )
            )
    ConversationParticipant.objects.bulk_create(
        to_create, ignore_conflicts=True,
    )


def noop(apps, schema_editor):
    # Non-reversible: we can't tell backfilled rows from organic ones.
    pass


class Migration(migrations.Migration):

    dependencies = [
        ('ai', '0033_add_conversation_hidden'),
        ('projects', '0043_backfill_note_authors'),
    ]

    operations = [
        migrations.RunPython(backfill_channel_memberships, noop),
    ]
