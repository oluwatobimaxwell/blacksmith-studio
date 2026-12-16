from __future__ import annotations

__all__ = ['CapabilityMissing']


class CapabilityMissing(NotImplementedError):
    """A caller asked a provider for something it doesn't do, such as a
    subscription from a credits-only provider. Loud on purpose: a silent
    no-op would leave a workspace believing it had a plan it was never
    charged for."""

    def __init__(self, provider: str, capability: str) -> None:
        self.provider = provider
        self.capability = capability
        super().__init__(f'{provider} does not offer {capability}.')
