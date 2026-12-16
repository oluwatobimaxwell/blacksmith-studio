"""Backfill `AgentRun` rows for every existing GROWTH_REVIEW
conversation that's missing the EM run.

`GrowthReviewService._ensure_growth_review_conversation` originally
created the conversation + participants but NOT the AgentRun. Chat
dispatch keys off `agent_runs` (not participants), so any existing
growth_review conversation triggered the "multiple agents; specify
target_agent_slug" error on every message. A code-level fix
(`get_or_create` on every schedule call) ships alongside this
migration, but conversations already in the wild without a fresh
schedule call would stay broken until the apprentice happened to
re-schedule. This migration backfills them all in one pass.

Idempotent — `get_or_create` is a no-op on conversations that
already have the run.
"""

from __future__ import annotations

from django.db import migrations


def backfill_growth_review_runs(apps, schema_editor):
    Conversation = apps.get_model('ai', 'Conversation')
    AgentRun = apps.get_model('ai', 'AgentRun')

    em_slug = 'boluwatife'
    convos = Conversation.objects.filter(kind='growth_review')
    for convo in convos.iterator():
        AgentRun.objects.get_or_create(
            conversation=convo, agent_slug=em_slug,
        )


def reverse_noop(apps, schema_editor):
    # No reverse — we don't know which runs were original vs
    # backfilled, and AgentRun is cheap. Leaving them is safe.
    return


class Migration(migrations.Migration):

    dependencies = [
        ('ai', '0029_alter_conversation_kind'),
    ]

    operations = [
        migrations.RunPython(
            backfill_growth_review_runs, reverse_noop,
        ),
    ]
