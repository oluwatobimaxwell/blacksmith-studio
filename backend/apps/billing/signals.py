"""Billing signals: the plan catalog cache, the default catalog, and
`workspace_expired` for other apps to hear.

Imported by `BillingConfig.ready()`. Signup makes no subscription: a
workspace gets its trial when it's created
(`OrganizationService.create_workspace`).
"""

from __future__ import annotations

from django.db.models.signals import post_delete, post_migrate, post_save
from django.dispatch import Signal, receiver

from apps.billing.models import Plan, PlanPrice, PreviewSize
from apps.billing.plans import PlanCatalog
from apps.billing.plans.default_plans import DefaultPlans


#: Sent when a workspace's trial ends without a plan. Arguments:
#: `organization`, `subscription`. Lets other apps react (previews sleep)
#: without billing knowing they exist.
workspace_expired = Signal()


@receiver([post_save, post_delete], sender=Plan)
@receiver([post_save, post_delete], sender=PlanPrice)
@receiver([post_save, post_delete], sender=PreviewSize)
def clear_plan_catalog(sender, **kwargs):
    PlanCatalog.clear()


@receiver(post_migrate)
def ensure_default_plans(sender, using='default', **kwargs):
    """The starting catalog, into an empty plan table after any migrate,
    a test runner's flush included."""
    if sender.name == 'apps.billing':
        DefaultPlans.ensure(using=using)
