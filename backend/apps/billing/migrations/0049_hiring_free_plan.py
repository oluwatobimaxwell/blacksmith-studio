"""Hiring Free: a $0 plan every hiring workspace starts on, posting jobs and
running the pipeline with 500 AI credits a month for Claire's interviews.

The plan is added only to a catalogue that predates it (`DefaultPlans` fills
an empty one). Hiring workspaces with no plan, or whose paid plan ended, move
onto it."""

from django.core.cache import cache
from django.db import migrations
from django.db.models import Q

SLUG = 'hiring_free'


def add_hiring_free(apps, schema_editor):
    Plan = apps.get_model('billing', 'Plan')
    PlanPrice = apps.get_model('billing', 'PlanPrice')
    PreviewSize = apps.get_model('billing', 'PreviewSize')
    Subscription = apps.get_model('billing', 'Subscription')

    if Plan.objects.exists() and not Plan.objects.filter(slug=SLUG).exists():
        plan = Plan.objects.create(
            slug=SLUG, name='Hiring Free', workspace_kind='hiring', is_listed=True, order=9,
            monthly_credits=500, included_seats=0, max_live_previews=0,
            preview_size=PreviewSize.objects.filter(slug='small').first(),
        )
        for interval in ('month', 'year'):
            PlanPrice.objects.create(plan=plan, kind='plan', currency='usd', interval=interval, amount_minor=0)

    if Plan.objects.filter(slug=SLUG).exists():
        Subscription.objects.filter(organization__kind='hiring').filter(Q(plan_slug='') | Q(status='canceled')).update(
            plan_slug=SLUG, status='active', expired_at=None, trial_end=None, provider_subscription_id='',
            provider_price=None, current_period_start=None, current_period_end=None, cancel_at_period_end=False,
        )
    cache.delete('billing:plan-catalog:v3')


def remove_hiring_free(apps, schema_editor):
    Plan = apps.get_model('billing', 'Plan')
    Subscription = apps.get_model('billing', 'Subscription')
    Subscription.objects.filter(plan_slug=SLUG).update(plan_slug='', status='expired')
    Plan.objects.filter(slug=SLUG).delete()
    cache.delete('billing:plan-catalog:v3')


class Migration(migrations.Migration):
    dependencies = [
        ('billing', '0048_providerprice_seat_bundles'),
    ]

    operations = [migrations.RunPython(add_hiring_free, remove_hiring_free)]
