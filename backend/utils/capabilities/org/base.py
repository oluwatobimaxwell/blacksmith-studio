"""`OrgCapability` — intermediate base for capabilities scoped to an
organisation.

Handles the boilerplate every org capability shared: pull
`organization` out of scope, deny if missing, look up the caller's
active `OrganizationManager` row, deny if not a manager, and hand
off to the subclass with a resolved manager. Subclasses only encode
the role → decision mapping.

Two escape hatches for richer needs:

  - Override `evaluate_for_manager` when the decision depends on the
    manager itself (role + status + attributes) — plan-tier gating,
    per-instance rules, etc.
  - Override `evaluate` when the capability needs the full scope
    (e.g. checking a target member alongside the org).

Typical subclasses declare their display text and allowed roles."""

from __future__ import annotations

from typing import Any, ClassVar

from utils.capabilities.base import Capability
from utils.capabilities.org._helpers import active_manager
from utils.capabilities.result import CapabilityResult
from utils.capabilities.workspace_members import deny_without_members


class OrgCapability(Capability):
    #: Short name shown in the workspace Permissions screen.
    label: ClassVar[str] = ''

    #: Manager roles the capability allows. Empty by default — a
    #: subclass that doesn't set this denies everyone.
    ALLOWED_ROLES: ClassVar[frozenset[str]] = frozenset()

    #: Human-readable reason returned when the caller's role isn't in
    #: `ALLOWED_ROLES`. Keep it short and non-technical — it surfaces
    #: verbatim in tooltips, 403 bodies, and log lines.
    DENIED_REASON: ClassVar[str] = 'You do not have permission to perform this action.'

    #: Only for a workspace with members (not a personal one).
    NEEDS_MEMBERS: ClassVar[bool] = False

    def evaluate(self, user: Any, **scope: Any) -> CapabilityResult:
        organization = scope.get('organization')
        cache = scope.get('_cache')
        if organization is None:
            return CapabilityResult.deny('No organisation in scope.')
        if self.NEEDS_MEMBERS and not organization.has_members:
            return deny_without_members()
        manager = active_manager(user, organization, cache)
        if manager is None:
            return CapabilityResult.deny(
                "You aren't a manager of this organisation.",
            )
        return self.evaluate_for_manager(manager)

    def evaluate_for_manager(self, manager: Any) -> CapabilityResult:
        """Default: allow when the manager's role is in
        `ALLOWED_ROLES`, deny with `DENIED_REASON` otherwise.
        Subclasses override this when the decision needs more than the
        role — plan tier, per-instance attributes, etc."""
        if manager.role in self.ALLOWED_ROLES:
            return CapabilityResult.allow()
        return CapabilityResult.deny(self.DENIED_REASON)
