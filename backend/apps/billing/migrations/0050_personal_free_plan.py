"""Free for personal workspaces: a $0 plan with 250 AI credits a month and no
previews, where a personal workspace lands when its trial or a paid plan ends.

The plan is added only to a catalogue that predates it (`DefaultPlans` fills
an empty one). Personal workspaces whose trial ended, or whose plan was
cancelled, move onto it."""

from django.core.cache import cache
from django.db import migrations
from django.db.models import Q

SLUG = 'personal_free'


def add_personal_free(apps, schema_editor):
    Plan = apps.get_model('billing', 'Plan')
    PlanPrice = apps.get_model('billing', 'PlanPrice')
    PreviewSize = apps.get_model('billing', 'PreviewSize')
    Subscription = apps.get_model('billing', 'Subscription')

    if Plan.objects.exists() and not Plan.objects.filter(slug=SLUG).exists():
        plan = Plan.objects.create(
            slug=SLUG, name='Free', workspace_kind='personal', is_listed=True, order=0,
            monthly_credits=250, max_live_previews=0,
            preview_size=PreviewSize.objects.filter(slug='small').first(),
        )
        for interval in ('month', 'year'):
            PlanPrice.objects.create(plan=plan, kind='plan', currency='usd', interval=interval, amount_minor=0)

    if Plan.objects.filter(slug=SLUG).exists():
        Subscription.objects.filter(organization__kind='personal').filter(Q(status='expired') | Q(status='canceled')).update(
            plan_slug=SLUG, status='active', expired_at=None, trial_end=None, provider_subscription_id='',
            provider_price=None, current_period_start=None, current_period_end=None, cancel_at_period_end=False,
        )
    cache.delete('billing:plan-catalog:v3')


def remove_personal_free(apps, schema_editor):
    Plan = apps.get_model('billing', 'Plan')
    Subscription = apps.get_model('billing', 'Subscription')
    Subscription.objects.filter(plan_slug=SLUG).update(plan_slug='trial', status='expired')
    Plan.objects.filter(slug=SLUG).delete()
    cache.delete('billing:plan-catalog:v3')


class Migration(migrations.Migration):
    dependencies = [
        ('billing', '0049_hiring_free_plan'),
    ]

    operations = [migrations.RunPython(add_personal_free, remove_personal_free)]
