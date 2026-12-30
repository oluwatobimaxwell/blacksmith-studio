"""The palette an email is drawn in: its product's, as `base.html` names it, or forge's outside one."""

from __future__ import annotations

from typing import Any

from apps.notifications.emails.email_product import EmailProduct
from apps.notifications.emails.palette import EmailPalette

__all__ = ['palette_of']


def palette_of(context: Any) -> type[EmailPalette]:
    product = context.get('product')
    return product.palette if isinstance(product, EmailProduct) else EmailPalette
