"""`PlanCatalog` — the plan rows, read as the `PlanDefinition`s callers use.

Staff edit plans in the database; everything that asks about a plan
still gets the same frozen `PlanDefinition` it always did. Cached for
`PLAN_CATALOG_CACHE_SECONDS`, and cleared whenever a plan row changes.
"""

from __future__ import annotations

from django.conf import settings
from django.core.cache import cache

from apps.billing.plans.definitions import PlanDefinition, PreviewSizeSpec
from apps.billing.plans.no_plan import NO_PLAN, NO_PLAN_SLUG

__all__ = ['PlanCatalog', 'UnknownPlanSlug']


class UnknownPlanSlug(KeyError):
    """Raised when a slug names no plan in the catalog."""


class PlanCatalog:
    # Versioned with `PlanDefinition`'s shape: a cached copy of an older
    # shape would come back missing fields.
    CACHE_KEY = 'billing:plan-catalog:v3'

    @classmethod
    def all(cls) -> dict[str, PlanDefinition]:
        """Every plan by slug, in catalog order."""
        seconds = settings.PLAN_CATALOG_CACHE_SECONDS
        if seconds:
            cached = cache.get(cls.CACHE_KEY)
            if cached is not None:
                return cached
        plans = cls._load()
        if seconds:
            cache.set(cls.CACHE_KEY, plans, seconds)
        return plans

    @classmethod
    def get(cls, slug: str) -> PlanDefinition:
        """The plan by slug; `NO_PLAN` for a workspace that has none."""
        if slug == NO_PLAN_SLUG:
            return NO_PLAN
        plans = cls.all()
        try:
            return plans[slug]
        except KeyError as exc:
            raise UnknownPlanSlug(f'No plan with slug {slug!r}. Known slugs: {sorted(plans)}') from exc

    @classmethod
    def exists(cls, slug: str) -> bool:
        return slug in cls.all()

    @classmethod
    def upgrade_for(cls, slug: str) -> str | None:
        """The next listed plan up for the same workspace kind. None from
        an unlisted plan: those are assigned, not climbed out of."""
        current = cls.get(slug)
        if not current.is_listed:
            return None
        above = [
            plan for plan in cls.all().values()
            if plan.is_listed and plan.workspace_kind == current.workspace_kind and plan.order > current.order
        ]
        return min(above, key=lambda plan: plan.order).slug if above else None

    @classmethod
    def require_offered_to(cls, slug: str, kind: str) -> PlanDefinition:
        """The plan, if a workspace of this kind may have it: none for a kind that pays only with credits."""
        from apps.billing.exceptions import CreditOnlyWorkspace, PlanNotForWorkspace
        from apps.billing.mode import is_credit_kind

        if is_credit_kind(kind):
            raise CreditOnlyWorkspace(kind=kind)
        plan = cls.get(slug)
        if plan.workspace_kind != kind:
            raise PlanNotForWorkspace(plan_slug=slug, kind=kind)
        return plan

    @classmethod
    def require_for_sale(cls, slug: str, kind: str) -> PlanDefinition:
        """The plan, if a workspace of this kind may buy it: a kind that pays by plan, offered to the kind, and not
        free."""
        from apps.billing.exceptions import FreePlanNotForSale

        plan = cls.require_offered_to(slug, kind)
        if plan.is_free:
            raise FreePlanNotForSale(plan_slug=slug)
        return plan

    @classmethod
    def clear(cls) -> None:
        cache.delete(cls.CACHE_KEY)

    @classmethod
    def _load(cls) -> dict[str, PlanDefinition]:
        from apps.billing.models import Plan

        from apps.billing.models import PreviewSize

        rows = Plan.objects.select_related('preview_size').prefetch_related('prices')
        smallest = PreviewSize.objects.first()
        return {row.slug: cls._definition(row, row.preview_size or smallest) for row in rows}

    @staticmethod
    def _size(row) -> PreviewSizeSpec | None:
        if row is None:
            return None
        return PreviewSizeSpec(
            slug=row.slug, name=row.name, cpus=float(row.cpus), memory_mb=row.memory_mb,
            database_mb=row.database_mb, redis_mb=row.redis_mb, idle_minutes=row.idle_minutes,
        )

    @classmethod
    def _definition(cls, row, size) -> PlanDefinition:
        from apps.billing.enums import Currency, PriceInterval, PriceKind

        prices = {(one.kind, one.currency, one.interval): one.amount_minor for one in row.prices.all()}
        return PlanDefinition(
            slug=row.slug,
            name=row.name,
            workspace_kind=row.workspace_kind,
            price_usd_cents=prices.get((PriceKind.PLAN, Currency.USD, PriceInterval.MONTH), 0),
            annual_price_usd_cents=prices.get((PriceKind.PLAN, Currency.USD, PriceInterval.YEAR), 0),
            monthly_credits=row.monthly_credits,
            topup_discount_percent=row.topup_discount_percent,
            is_listed=row.is_listed,
            order=row.order,
            preview_size=cls._size(size),
            max_live_previews=row.max_live_previews,
            included_seats=row.included_seats,
            extra_seat_credits=row.extra_seat_credits,
            extra_seat_price_usd_cents=prices.get((PriceKind.EXTRA_SEAT, Currency.USD, PriceInterval.MONTH), 0),
            annual_extra_seat_price_usd_cents=prices.get((PriceKind.EXTRA_SEAT, Currency.USD, PriceInterval.YEAR), 0),
        )
