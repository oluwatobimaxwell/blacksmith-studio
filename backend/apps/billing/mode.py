"""Billing-mode switch — `plan`, `credit` or `usage`.

Read `settings.BILLING_MODE` through these helpers so the rest of the
app never string-compares the setting inline. See `config/settings/
base/payments.py` for the semantics of each mode.

`usage` is for an instance a team runs itself, on its own AI keys:
every charge is still written, so usage shows per member and project,
but nothing is limited and nothing is for sale. It is the deployment's
for every workspace, whatever its kind.

A workspace's mode is its own: a kind in `CREDIT_KINDS` pays only with
credits whatever the deployment says, and the rest follow the setting.
Anything that knows the workspace asks with the `_for` helpers; the
deployment-wide ones are for what has no workspace.
"""

from __future__ import annotations

from django.conf import settings

from apps.organizations.enums import OrganizationKind

PLAN_MODE = 'plan'
CREDIT_MODE = 'credit'
USAGE_MODE = 'usage'

MODES: tuple[str, ...] = (PLAN_MODE, CREDIT_MODE, USAGE_MODE)

#: Kinds of workspace that pay only with credits: no plan, no trial, no seats.
CREDIT_KINDS: tuple[str, ...] = (OrganizationKind.TEAM,)


def billing_mode() -> str:
    """The configured mode, defaulting to `plan` for any unset or
    unrecognised value so a typo can never silently unlock everything."""
    mode = getattr(settings, 'BILLING_MODE', PLAN_MODE)
    return mode if mode in MODES else PLAN_MODE


def is_credit_mode() -> bool:
    return billing_mode() == CREDIT_MODE


def is_plan_mode() -> bool:
    return billing_mode() == PLAN_MODE


def is_usage_mode() -> bool:
    """Usage counted, never limited, nothing sold."""
    return billing_mode() == USAGE_MODE


def plan_limits_enforced() -> bool:
    """Whether the plan decides anything: billing is on and in plan mode.
    Credit mode leaves the wallet as the only constraint."""
    return settings.BILLING_ENABLED and is_plan_mode()


def is_credit_kind(kind: str | None) -> bool:
    """Whether a kind of workspace pays only with credits."""
    return kind in CREDIT_KINDS


def billing_mode_for(organization) -> str:
    """The workspace's mode: usage on a usage deployment, whatever the kind;
    otherwise credit for a kind that pays only with credits, and the
    deployment's for the rest. No workspace reads as the deployment's."""
    if is_usage_mode():
        return USAGE_MODE
    if is_credit_kind(getattr(organization, 'kind', None)):
        return CREDIT_MODE
    return billing_mode()


def is_credit_mode_for(organization) -> bool:
    return billing_mode_for(organization) == CREDIT_MODE


def is_plan_mode_for(organization) -> bool:
    """Whether the workspace pays by plan, so plans, trials and dunning concern it."""
    return billing_mode_for(organization) == PLAN_MODE


def is_usage_mode_for(organization) -> bool:
    return billing_mode_for(organization) == USAGE_MODE


def plan_limits_enforced_for(organization) -> bool:
    """Whether the workspace's plan decides anything: billing is on and the
    workspace pays by plan."""
    return settings.BILLING_ENABLED and billing_mode_for(organization) == PLAN_MODE
