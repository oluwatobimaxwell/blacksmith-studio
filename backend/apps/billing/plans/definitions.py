"""Shapes for the plan catalog.

`PlanDefinition` is the one declarative type every plan is read as.
Every plan includes every feature; a plan says which workspace kind it
is for, what it costs, how many credits a month come with it, what it
takes off top-ups, and how much preview it gets.

Prices are stored in **USD cents** (USD × 100) — USD is the canonical
display currency, NGN is derived at the payment-provider edge via
`settings.NGN_PER_USD` when Paystack needs a naira amount.

Plans are rows (`Plan`); `PlanCatalog` builds these from them.
"""

from __future__ import annotations

from dataclasses import dataclass


@dataclass(frozen=True)
class PreviewSizeSpec:
    """A `PreviewSize` row, as the plan carries it."""

    slug: str
    name: str
    cpus: float
    memory_mb: int
    database_mb: int
    redis_mb: int
    idle_minutes: int

    @property
    def has_redis(self) -> bool:
        return self.redis_mb > 0

    @property
    def runs(self) -> str:
        """What a preview of this size runs: "PostgreSQL, a backend
        server, a frontend server and Redis"."""
        parts = ['PostgreSQL', 'a backend server', 'a frontend server', *(['Redis'] if self.has_redis else [])]
        return f"{', '.join(parts[:-1])} and {parts[-1]}"

    @property
    def summary(self) -> str:
        """What it runs on, as people read it: "1 vCPU, 1 GB"."""
        memory = f'{self.memory_mb / 1024:g} GB' if self.memory_mb >= 1024 else f'{self.memory_mb} MB'
        return f'{self.cpus:g} vCPU, {memory}'


@dataclass(frozen=True)
class PlanDefinition:
    slug: str
    name: str
    #: The `OrganizationKind` value of the workspaces it is for.
    workspace_kind: str

    price_usd_cents: int
    annual_price_usd_cents: int

    monthly_credits: int
    #: 0 to 100, taken off the top-up rate.
    topup_discount_percent: int = 0

    # When False, the plan is excluded from the public pricing API and
    # the in-product plans list; it stays assignable by staff.
    is_listed: bool = True

    #: Position in the catalog; within a workspace kind, the upgrade path.
    order: int = 0

    #: None only while no size exists at all.
    preview_size: PreviewSizeSpec | None = None
    #: Previews up at once across the workspace; None is unlimited.
    max_live_previews: int | None = None

    #: Learners, developers, or trials a month the price includes, by the
    #: workspace kind; None for a plan with no seats.
    included_seats: int | None = None
    extra_seat_credits: int = 0
    extra_seat_price_usd_cents: int = 0
    #: The monthly price of an extra seat when billed yearly.
    annual_extra_seat_price_usd_cents: int = 0

    @property
    def is_free(self) -> bool:
        """Costs nothing: a workspace starts on it and comes back to it, never buys it."""
        return self.price_usd_cents <= 0

    @property
    def has_seats(self) -> bool:
        return self.included_seats is not None

    @property
    def sells_extra_seats(self) -> bool:
        return self.has_seats and self.extra_seat_price_usd_cents > 0
