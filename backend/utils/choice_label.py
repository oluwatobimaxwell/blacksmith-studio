"""`choice_label(Specialization, 'qa')` → `Quality Assurance`: a choice's label, an unknown value as itself, a blank one
as `blank`."""

from __future__ import annotations

__all__ = ['choice_label']


def choice_label(choices, value: str, *, blank: str = '') -> str:
    if not value:
        return blank
    try:
        return choices(value).label
    except ValueError:
        return value
