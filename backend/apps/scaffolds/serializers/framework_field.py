"""`FrameworkField` — a backend or frontend answer, on the way in."""

from __future__ import annotations

from rest_framework import serializers

__all__ = ['FrameworkField']


class FrameworkField(serializers.CharField):
    """Checked against the CLI's own list in `ScaffoldSpec`. Blank takes
    the CLI's default; anything else it does not know is refused rather
    than defaulted, because it is a client offering something we never
    served."""

    def __init__(self, half: str, **kwargs) -> None:
        self.half = half
        kwargs.setdefault('required', False)
        kwargs.setdefault('allow_blank', True)
        super().__init__(**kwargs)

    def to_internal_value(self, data) -> str:
        from apps.scaffolds.services import ScaffoldSpec

        value = super().to_internal_value(data)
        if not ScaffoldSpec.knows(self.half, value):
            raise serializers.ValidationError(ScaffoldSpec.choose_message(self.half))
        return value
