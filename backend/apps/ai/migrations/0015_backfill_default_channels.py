"""Backfill default channels for every existing project.

Idempotent: matches existing default channels by `(project, title)` so
a re-run (or the test database creating projects after this migration
runs) is a no-op.

Inlines the channel spec rather than importing from
`apps.ai.services.default_channels` so the migration stays
self-contained — future changes to the spec list won't retroactively
alter what this migration seeded on first deploy. New projects
created after this point flow through the live spec via
`ProjectViewSet.perform_create`.
"""

from django.db import migrations


# Inlined snapshot of the spec at the time of this migration. Each
# entry: (title, topic, member_role_keys, order).
_SEED_CHANNELS = [
    (
        'general',
        "The team room. Quick chats, links, half-formed thoughts, "
        "or anything that doesn't fit somewhere more specific. "
        "Everyone listens here — feel free to just think out loud.",
        [
            'em', 'staff', 'tl', 'pm', 'designer',
            'senior_fe', 'senior_be', 'senior_db', 'devops',
            'qa', 'security',
        ],
        1,
    ),
    (
        'standups',
        "Daily rhythm. What you shipped yesterday, what you're "
        "picking up today, what's in the way. Keep it short — a "
        "few lines is plenty. The team uses these to track "
        "progress, surface blockers, and nudge priorities.",
        ['em', 'tl', 'staff'],
        2,
    ),
    (
        'help',
        "Stuck on anything? Ask here. There is no question too "
        "basic — that's the whole point of this room. The team "
        "meets you where you are; the right specialist will jump "
        "in based on what you're asking.",
        [
            'em', 'tl', 'staff',
            'senior_fe', 'senior_be', 'senior_db', 'devops',
            'qa', 'security', 'pm', 'designer',
        ],
        3,
    ),
    (
        'planning',
        "Where work gets scoped before it gets built. Sprint "
        "shaping, trade-off calls, and what's being picked up "
        "next. Lurk to see how seniors think through "
        "scope — half of senior engineering is the conversations "
        "that happen here.",
        ['em', 'tl', 'pm', 'staff'],
        4,
    ),
    (
        'code-review',
        "PR discussions, architecture calls, and code-quality "
        "threads. Bring a question about a change, an "
        "implementation choice, or a 'why did we do it that way' "
        "moment. Specialists weigh in based on what touches their "
        "area; the TL keeps the bar consistent.",
        ['tl', 'senior_fe', 'senior_be', 'senior_db', 'devops'],
        5,
    ),
    (
        'design',
        "Product shape and UX flows. How a vague idea turns into "
        "something specific and shippable. PM frames the problem, "
        "the designer sketches solutions, the TL grounds it in "
        "what's actually buildable.",
        ['pm', 'designer', 'tl'],
        6,
    ),
]

# role_key → agent slug. Inlined to keep this migration self-contained
# (matches the registry as of this migration's deploy).
_ROLE_KEY_TO_SLUG = {
    'em': 'adaeze',
    'staff': 'lars',
    'tl': 'maya',
    'pm': 'naledi',
    'designer': 'mei',
    'senior_fe': 'ravi',
    'senior_be': 'tunde',
    'senior_db': 'rosa',
    'devops': 'yusuf',
    'qa': 'farah',
    'security': 'aleks',
}


def seed_for_existing_projects(apps, schema_editor):
    Project = apps.get_model('projects', 'Project')
    Conversation = apps.get_model('ai', 'Conversation')
    ConversationParticipant = apps.get_model('ai', 'ConversationParticipant')

    for project in Project.objects.iterator():
        existing_titles = set(
            Conversation.objects.filter(
                project=project,
                kind='channel',
                is_default=True,
            ).values_list('title', flat=True)
        )
        for title, topic, role_keys, _order in _SEED_CHANNELS:
            if title in existing_titles:
                continue
            convo = Conversation.objects.create(
                kind='channel',
                title=title,
                topic=topic,
                project=project,
                is_pinned=True,
                is_default=True,
            )
            ConversationParticipant.objects.create(
                conversation=convo,
                user=project.user,
            )
            for role_key in role_keys:
                slug = _ROLE_KEY_TO_SLUG.get(role_key)
                if not slug:
                    continue
                ConversationParticipant.objects.create(
                    conversation=convo,
                    agent_slug=slug,
                )


class Migration(migrations.Migration):

    dependencies = [
        ('ai', '0014_conversation_pinned_default'),
        ('projects', '0003_intro_completed_at'),
    ]

    operations = [
        migrations.RunPython(
            seed_for_existing_projects,
            reverse_code=migrations.RunPython.noop,
        ),
    ]
