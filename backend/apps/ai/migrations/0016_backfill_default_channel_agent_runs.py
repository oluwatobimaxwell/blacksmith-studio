"""Backfill `AgentRun` rows for default-seeded channel agents.

The original `seed_default_channels` (and the corresponding backfill
in 0015) created `ConversationParticipant` rows for the seeded agents
but skipped the matching `AgentRun` row. The message pipeline keys
off `AgentRun` to decide who responds, so those channels surfaced
"Agent 'X' is not in this conversation" / "This conversation has
multiple agents; specify target_agent_slug" errors as soon as the
user tried to post.

This migration walks every default channel and creates any missing
`AgentRun` rows. Safe to re-run: `get_or_create` keys on
`(conversation, agent_slug)`, the same uniqueness already enforced
at the DB layer.
"""

from django.db import migrations


def backfill(apps, schema_editor):
    Conversation = apps.get_model('ai', 'Conversation')
    ConversationParticipant = apps.get_model('ai', 'ConversationParticipant')
    AgentRun = apps.get_model('ai', 'AgentRun')

    default_channels = Conversation.objects.filter(
        kind='channel', is_default=True,
    )
    for convo in default_channels.iterator():
        slugs = (
            ConversationParticipant.objects
            .filter(conversation=convo)
            .exclude(agent_slug='')
            .values_list('agent_slug', flat=True)
        )
        for slug in slugs:
            AgentRun.objects.get_or_create(
                conversation=convo,
                agent_slug=slug,
            )


def noop(apps, schema_editor):  # noqa: ARG001
    # Reverse is intentionally a no-op — the AgentRun rows may now
    # carry meaningful state (token totals, error messages, status
    # transitions) that we don't want to drop on a rollback.
    pass


class Migration(migrations.Migration):
    dependencies = [
        ('ai', '0015_backfill_default_channels'),
    ]

    operations = [
        migrations.RunPython(backfill, reverse_code=noop),
    ]
