"""What Previews says as a release moves, for a product to act on."""

from __future__ import annotations

from django.dispatch import Signal

__all__ = ['preview_went_live']

#: A release is being served at its address. Sent with `environment`.
preview_went_live = Signal()
