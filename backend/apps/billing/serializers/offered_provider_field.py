from __future__ import annotations

from collections.abc import Callable

from rest_framework import serializers

__all__ = ['OfferedProviderField']


class OfferedProviderField(serializers.CharField):
    """A provider slug the buyer chose, from those on offer.

    Anything else is a stale client or a hand-edited request, and both
    would otherwise reach `get_provider`, which raises `UnknownProvider`
    for a typo and, worse, returns a perfectly good unconfigured provider
    for a real slug whose keys are not set. A 400 naming the options is
    the answer to both. Blank leaves the deployment's default.
    """

    def __init__(self, *, offered: Callable[[], list[type]], **kwargs) -> None:
        self._offered = offered
        super().__init__(required=False, allow_blank=True, **kwargs)

    def to_internal_value(self, data) -> str:
        value = super().to_internal_value(data)
        if not value:
            return value
        offered = [cls.slug for cls in self._offered()]
        if value not in offered:
            raise serializers.ValidationError(
                f'{value!r} is not available. Choose one of: {", ".join(offered) or "(none configured)"}.',
            )
        return value
