from __future__ import annotations

from utils.refusal import Refusal

__all__ = ['ProviderUnavailable']


class ProviderUnavailable(Refusal, ValueError):
    """The chosen provider cannot take a payment on this deployment:
    registered, but holding no credentials."""
