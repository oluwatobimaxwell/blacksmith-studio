from django.core.cache import cache
from django.db import migrations
from django.utils import timezone

#: Only a personal workspace trials now. Every other kind's trial plan goes.
WORKSPACE_TRIALS = {'team': 'team_trial', 'school': 'school_trial', 'hiring': 'hiring_trial'}


def drop_workspace_trials(apps, schema_editor):
    """Team, school and hiring workspaces start with no plan: those on their
    kind's trial plan have none from now, and choose one to go on. Then
    the trial plans and their trial settings go."""
    Plan = apps.get_model('billing', 'Plan')
    Subscription = apps.get_model('billing', 'Subscription')
    TrialSettings = apps.get_model('billing', 'TrialSettings')

    slugs = set(WORKSPACE_TRIALS.values()) | set(
        TrialSettings.objects.filter(kind__in=WORKSPACE_TRIALS).values_list('plan__slug', flat=True)
    )
    on_trial = Subscription.objects.filter(organization__kind__in=WORKSPACE_TRIALS, plan_slug__in=slugs)
    on_trial.filter(expired_at__isnull=True).update(expired_at=timezone.now())
    on_trial.update(plan_slug='', status='expired', trial_end=None)
    TrialSettings.objects.filter(kind__in=WORKSPACE_TRIALS).delete()
    Plan.objects.filter(slug__in=WORKSPACE_TRIALS.values()).delete()
    cache.delete('billing:plan-catalog:v3')


class Migration(migrations.Migration):

    dependencies = [
        ('billing', '0046_paid_extra_seats'),
    ]

    operations = [
        migrations.RunPython(drop_workspace_trials, migrations.RunPython.noop),
    ]
