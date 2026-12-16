"""One-time cleanup: wipe any `ProjectMembership.contribution_summary`
that was written before the drafting prompt was rewritten to purpose-
built. The earlier prompt layered on top of the EM's chat persona and
occasionally produced conversational filler ("One sec, let me check
what's pending.") — those rows shouldn't stay on public portfolios.

Idempotent, and safe on empty DBs.
"""

from django.db import migrations

_CHAT_FILLER_PREFIXES = (
    'one sec', 'hold on', 'give me', 'let me', 'lemme',
    "i'll", 'i will ', 'checking', 'on it', 'got it',
    'sure', 'okay', 'ok,', 'ok!', 'hmm', 'wait',
    'here are', 'here is', "here's", 'below is', 'below are',
    'thanks', 'thank you', 'apologies', 'sorry',
)
_MIN_REMARK_LENGTH = 200


def clear_bad_summaries(apps, schema_editor):
    ProjectMembership = apps.get_model('projects', 'ProjectMembership')
    to_clear = []
    for row in ProjectMembership.objects.exclude(contribution_summary='').only(
        'pk', 'contribution_summary',
    ):
        text = (row.contribution_summary or '').strip()
        if not text:
            continue
        lowered = text.lower()
        is_bad = (
            len(text) < _MIN_REMARK_LENGTH
            or lowered.startswith(_CHAT_FILLER_PREFIXES)
            or (text.endswith('?') and len(text) < 400)
        )
        if is_bad:
            to_clear.append(row.pk)
    if to_clear:
        ProjectMembership.objects.filter(pk__in=to_clear).update(
            contribution_summary='',
            contribution_summary_updated_at=None,
        )


def noop_reverse(apps, schema_editor):
    """Reverse is a no-op — cleared text can't be restored."""


class Migration(migrations.Migration):
    dependencies = [
        ('projects', '0051_projectmembership_contribution_summary_and_more'),
    ]

    operations = [
        migrations.RunPython(clear_bad_summaries, noop_reverse),
    ]
