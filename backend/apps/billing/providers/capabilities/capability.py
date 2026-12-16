from __future__ import annotations

from abc import ABC
from typing import ClassVar, TypeVar

from apps.billing.providers.capabilities.capability_missing import CapabilityMissing

__all__ = ['Capability']

_Self = TypeVar('_Self', bound='Capability')


class Capability(ABC):
    """Something a provider can do. A provider has it by inheriting it."""

    #: How the capability reads in a sentence, for `CapabilityMissing`.
    LABEL: ClassVar[str]

    @classmethod
    def of(cls: type[_Self], provider) -> _Self:
        """The provider, as this capability, or `CapabilityMissing`."""
        if cls.offered_by(type(provider)):
            return provider
        raise CapabilityMissing(getattr(provider, 'slug', type(provider).__name__), cls.LABEL)

    @classmethod
    def for_slug(cls: type[_Self], slug: str) -> _Self:
        """The registered provider `slug`, as this capability."""
        from apps.billing.providers.registry import get_provider

        return cls.of(get_provider(slug))

    @classmethod
    def for_subscription(cls: type[_Self], subscription) -> _Self:
        """The provider billing `subscription`, as this capability."""
        return cls.for_slug(subscription.billing_provider)

    @classmethod
    def offered_by(cls, provider_cls: type) -> bool:
        """Whether a provider class has it and has it switched on, without
        building one."""
        if not issubclass(provider_cls, cls):
            return False
        switched_on = getattr(provider_cls, 'switched_on', None)
        return switched_on is None or switched_on(cls)
