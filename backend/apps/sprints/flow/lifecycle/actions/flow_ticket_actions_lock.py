"""`FlowTicketActionsLock` — one worker at a time runs a ticket's Flow stage actions, so a move's leaving and entering
actions, and those of the moves after it, run one by one in the order they were written."""

from __future__ import annotations

from services.developer.checkout_lock import CheckoutLock

__all__ = ['FlowTicketActionsLock']


class FlowTicketActionsLock(CheckoutLock):
    KEY_TEMPLATE = 'flow:actions:{project_id}'
