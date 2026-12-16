from __future__ import annotations

from urllib.parse import parse_qsl, urlencode, urlparse, urlunparse

from apps.billing.providers.paystack.constants import PENDING_TAG

__all__ = ['pending_return_url']


def pending_return_url(success_url: str) -> str:
    """Where Paystack returns the buyer, tagged honestly.

    Paystack takes one `callback_url` and sends everyone there after any
    completed attempt: a decline lands on it exactly as a payment does,
    carrying nothing but a reference. So the URL the app built for a
    *successful* return would have it congratulate someone whose card
    was refused.

    Retagged `checkout=pending`, which the landing page reads as "we do
    not know yet". The webhook is what settles it. The tag and its
    reader are two halves of one agreement: see `utils/checkout-paths.ts`,
    which owns the `checkout=` vocabulary this writes into.
    """
    parts = urlparse(success_url)
    query = [(k, v) for k, v in parse_qsl(parts.query) if k != 'checkout']
    query.append(('checkout', PENDING_TAG))
    return urlunparse(parts._replace(query=urlencode(query)))
