"""Data migration: rename the EM agent's stored slug from the legacy
`boluwatife` to `adaeze`, matching the display name.

Touches every column that stores an `AgentSlug` value. Reversible so a
rollback restores the old id. Pure data — the choices/default change
rides in the sibling `AlterField` migrations this one depends on.
"""

from django.db import migrations

OLD_SLUG = 'boluwatife'
NEW_SLUG = 'adaeze'

# (app_label, model_name, field_name) for every column holding a slug.
SLUG_FIELDS = [
    ('ai', 'AgentRun', 'agent_slug'),
    ('ai', 'CallParticipant', 'agent_slug'),
    ('ai', 'CallTurn', 'speaker_agent_slug'),
    ('ai', 'ConversationParticipant', 'agent_slug'),
    ('organizations', 'StandupSummary', 'captured_by_agent'),
    ('projects', 'ProjectDocument', 'created_by_agent_slug'),
    ('sprints', 'Sprint', 'brief_set_by_agent'),
    ('sprints', 'Sprint', 'em_note_set_by_agent'),
    ('sprints', 'Sprint', 'focus_set_by_agent'),
    ('sprints', 'SprintEvent', 'actor_agent_slug'),
    ('sprints', 'SprintMember', 'agent_slug'),
    ('sprints', 'Task', 'assignee_agent_slug'),
    ('sprints', 'TaskComment', 'author_agent_slug'),
]


def _remap(apps, from_slug, to_slug):
    for app_label, model_name, field in SLUG_FIELDS:
        try:
            model = apps.get_model(app_label, model_name)
        except LookupError:
            # The model does not exist yet at this point in history.
            # That is not a problem to fix here: a table that has not
            # been created has no rows to rename, and anything written
            # later already uses the new slug. This migration only ever
            # ran before those tables by an accident of ordering, which
            # a later cross-app FK was free to change.
            continue
        model.objects.filter(**{field: from_slug}).update(**{field: to_slug})


def forwards(apps, schema_editor):
    _remap(apps, OLD_SLUG, NEW_SLUG)


def backwards(apps, schema_editor):
    _remap(apps, NEW_SLUG, OLD_SLUG)


class Migration(migrations.Migration):

    dependencies = [
        ('ai', '0038_alter_agentrun_agent_slug_and_more'),
        ('organizations', '0016_alter_standupsummary_captured_by_agent'),
        ('projects', '0048_alter_projectdocument_created_by_agent_slug'),
        ('sprints', '0022_alter_sprint_brief_set_by_agent_and_more'),
    ]

    operations = [
        migrations.RunPython(forwards, backwards),
    ]
