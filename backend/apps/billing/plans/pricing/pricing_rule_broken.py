"""`PricingRuleBroken` — a pricing table that breaks one of its rules."""

from __future__ import annotations

__all__ = ['PricingRuleBroken']


class PricingRuleBroken(ValueError):
    """A plan's figures break a pricing rule. Raised as the catalogue
    loads, so a table that would lose money can't ship. The message names
    the plan and the rule."""
