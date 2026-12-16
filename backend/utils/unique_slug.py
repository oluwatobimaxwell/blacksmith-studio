"""`unique_slug` — a slug made from a name, numbered until it is free."""

from __future__ import annotations

from collections.abc import Callable

from django.utils.text import slugify

__all__ = ['unique_slug']


def unique_slug(
    name: str, *, is_taken: Callable[[str], bool], fallback: str, max_length: int = 80, separator: str = '-',
) -> str:
    """`name` slugified, then `-2`, `-3`, … until `is_taken` says no.
    `fallback` stands in when slugify leaves nothing, such as a name in a
    non-Latin script. `separator` joins the words and the number: `_`
    for a slug that has to be an identifier."""
    base = (slugify(name).replace('-', separator) or fallback)[:max_length].strip(separator) or fallback
    candidate = base
    suffix = 2
    while is_taken(candidate):
        candidate = f"{base[:max_length - len(str(suffix)) - 1].rstrip(separator)}{separator}{suffix}"
        suffix += 1
    return candidate
