"""`Plan` — one tier of the catalog, edited by staff rather than shipped.

Every plan includes every feature. What tells plans apart is how many
credits a month come with it, how many seats it includes and what one
more costs, what it takes off top-ups, and how much preview it gets. Its prices hang off it (`prices`); `PlanCatalog` turns
the rows into the `PlanDefinition` callers read.
"""

from __future__ import annotations

from django.core.validators import MaxValueValidator
from django.db import models

from utils.models import BaseModel

from apps.organizations.enums import OrganizationKind

__all__ = ['Plan']


class Plan(BaseModel):
    slug = models.SlugField(max_length=40, unique=True)
    name = models.CharField(max_length=80)
    #: The kind of workspace the plan is for.
    workspace_kind = models.CharField(max_length=20, choices=OrganizationKind.choices)
    is_listed = models.BooleanField(default=True)
    #: Position within the catalog; within a workspace kind it is also the upgrade path.
    order = models.PositiveSmallIntegerField(default=0)

    monthly_credits = models.PositiveIntegerField(default=0)
    #: Taken off the top-up rate when a workspace on this plan buys more credits.
    topup_discount_percent = models.PositiveSmallIntegerField(default=0, validators=[MaxValueValidator(100)])

    #: Seats the price includes: learners, developers, or trials started
    #: a month, by the workspace kind. Empty for a plan with no seats.
    included_seats = models.PositiveIntegerField(null=True, blank=True)
    #: Credits a month each extra seat brings.
    extra_seat_credits = models.PositiveIntegerField(default=0)

    #: What its live previews get. Empty is the smallest size there is.
    preview_size = models.ForeignKey(
        'billing.PreviewSize', on_delete=models.PROTECT, null=True, blank=True, related_name='plans',
    )
    #: Previews up at once across the workspace. Empty is unlimited.
    max_live_previews = models.PositiveIntegerField(null=True, blank=True)

    class Meta:
        ordering = ['order', 'slug']

    def __str__(self) -> str:
        return self.name

    def save(self, *args, **kwargs) -> None:
        if not self._state.adding:
            stored = type(self).objects.filter(pk=self.pk).values_list('slug', flat=True).first()
            if stored and stored != self.slug:
                self._refuse_if_in_use(stored)
        super().save(*args, **kwargs)

    def delete(self, *args, **kwargs):
        self._refuse_if_in_use(self.slug)
        return super().delete(*args, **kwargs)

    @staticmethod
    def _refuse_if_in_use(slug: str) -> None:
        from apps.billing.exceptions import PlanInUse
        from apps.billing.models.subscription import Subscription

        count = Subscription.objects.filter(plan_slug=slug).count()
        if count:
            raise PlanInUse(slug, count)
