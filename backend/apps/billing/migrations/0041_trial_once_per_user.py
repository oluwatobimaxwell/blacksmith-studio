"""One free trial per person, whatever kind of workspace it went to, and
a team trial of 30 days like every kind but personal.

A person who already had trials in several kinds keeps the record of
their first; the rest are dropped so the new constraint holds. Nothing
about their existing workspaces changes. A team trial length still at
the old default of 7 days moves to 30; one staff changed is left alone.
"""

from django.conf import settings
from django.db import migrations, models


def keep_first_grant(apps, schema_editor):
    TrialGrant = apps.get_model('billing', 'TrialGrant')
    seen = set()
    for grant in TrialGrant.objects.order_by('user_id', 'created_at', 'id'):
        if grant.user_id in seen:
            grant.delete()
        else:
            seen.add(grant.user_id)


def lengthen_team_trial(apps, schema_editor):
    TrialSettings = apps.get_model('billing', 'TrialSettings')
    TrialSettings.objects.filter(kind='team', length_days=7).update(length_days=30)


class Migration(migrations.Migration):

    dependencies = [
        ('billing', '0040_remove_plan_trial_days'),
        ('organizations', '0023_drop_seat_override'),
        migrations.swappable_dependency(settings.AUTH_USER_MODEL),
    ]

    operations = [
        migrations.RemoveConstraint(
            model_name='trialgrant',
            name='billing_trialgrant_once_per_kind',
        ),
        migrations.RunPython(keep_first_grant, migrations.RunPython.noop),
        migrations.AddConstraint(
            model_name='trialgrant',
            constraint=models.UniqueConstraint(fields=('user',), name='billing_trialgrant_once_per_user'),
        ),
        migrations.RunPython(lengthen_team_trial, migrations.RunPython.noop),
    ]
