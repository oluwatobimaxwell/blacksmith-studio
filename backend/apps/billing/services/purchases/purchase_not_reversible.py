from __future__ import annotations

__all__ = ['PurchaseNotReversible']


class PurchaseNotReversible(Exception):
    """This purchase cannot be reversed, and the message says why in
    terms the admin looking at the row can act on."""
