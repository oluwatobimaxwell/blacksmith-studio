"""The school trial: thirty days and 5,000 AI credits, with room for 25
learners and their small previews, where a new school starts. When it ends
the school chooses a paid plan.

The plan is added only to a catalogue that predates it (`DefaultPlans` fills
an empty one); the school's trial settings are made from their defaults on
first use. Schools already made keep what they have."""

from django.core.cache import cache
from django.db import migrations

SLUG = 'school_trial'


def add_school_trial(apps, schema_editor):
    Plan = apps.get_model('billing', 'Plan')
    PlanPrice = apps.get_model('billing', 'PlanPrice')
    PreviewSize = apps.get_model('billing', 'PreviewSize')

    if Plan.objects.exists() and not Plan.objects.filter(slug=SLUG).exists():
        plan = Plan.objects.create(
            slug=SLUG, name='School trial', workspace_kind='school', is_listed=False, order=0,
            monthly_credits=5_000, included_seats=25, max_live_previews=25,
            preview_size=PreviewSize.objects.filter(slug='small').first(),
        )
        for interval in ('month', 'year'):
            PlanPrice.objects.create(plan=plan, kind='plan', currency='usd', interval=interval, amount_minor=0)
    cache.delete('billing:plan-catalog:v3')


def remove_school_trial(apps, schema_editor):
    Plan = apps.get_model('billing', 'Plan')
    TrialSettings = apps.get_model('billing', 'TrialSettings')
    TrialSettings.objects.filter(plan__slug=SLUG).delete()
    Plan.objects.filter(slug=SLUG).delete()
    cache.delete('billing:plan-catalog:v3')


class Migration(migrations.Migration):
    dependencies = [
        ('billing', '0051_trial_grant_per_kind'),
    ]

    operations = [migrations.RunPython(add_school_trial, remove_school_trial)]
