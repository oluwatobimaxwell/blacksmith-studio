from __future__ import annotations

__all__ = ['ProviderUnavailable']


class ProviderUnavailable(ValueError):
    """The chosen provider cannot take a payment on this deployment:
    registered, but holding no credentials."""
