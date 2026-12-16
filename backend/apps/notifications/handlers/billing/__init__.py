"""Billing audit-only notification handlers (Phase 9 legacy fold).

The actual emails ship from `apps.billing.emails`; these handlers
write the inbox + audit receipt only. `email_eligible=False` on each
keeps the dispatcher from double-sending."""

from . import handlers  # noqa: F401
