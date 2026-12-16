"""Helpers for deriving short uppercase identifier codes from free-form
names — used by `apps.projects` (Project.code) and `apps.sprints`
(Sprint.code) so both surfaces produce codes the same way.

Rules of the resulting code:
  - Must start with a letter (matches the regex
    `^[A-Z][A-Z0-9_]{1,11}$` used by both models).
  - 2–12 uppercase letters / digits / underscores.
  - Caller-supplied codes are always preferred; this helper only
    runs when the caller leaves the slot blank.
"""

from __future__ import annotations

import re
from typing import Callable


_TOKEN_SPLIT = re.compile(r'[^A-Za-z0-9]+')
_LEADING_NON_LETTER = re.compile(r'^[^A-Z]+')


def derive_code(name: str, *, max_length: int = 6) -> str:
    """Derive an uppercase handle from a free-form name.

    Strategy:
      1. Split the name on any non-alphanumeric run.
      2. Take the first character of each word, uppercased — usual
         acronym shape ("Onboarding polish" → "OP", "Channels v2" →
         "CV"). The result must start with a letter; leading digits
         are stripped.
      3. If the acronym is shorter than 2 chars, fall back to the
         first word truncated to `max_length` ("Lendkit" → "LENDKI").
      4. Returns '' when the name has no usable letters (caller
         falls back to a number-based default like `S{number:02d}`).
    """
    words = [w for w in _TOKEN_SPLIT.split(name or '') if w]
    if not words:
        return ''

    initials = _LEADING_NON_LETTER.sub('', ''.join(w[0] for w in words).upper())
    if len(initials) >= 2:
        return initials[:max_length]

    # Single-word names: use as much of the word as fits.
    first = _LEADING_NON_LETTER.sub('', words[0].upper())
    if len(first) >= 2:
        return first[:max_length]

    return ''


def unique_code(
    base: str,
    *,
    exists: Callable[[str], bool],
    max_length: int = 12,
    max_attempts: int = 99,
) -> str:
    """Suffix `base` with the smallest integer that makes it unique
    under the `exists` predicate. Returns `base` itself when it's
    already free.

    Used by both Project (per-user uniqueness) and Sprint (per-project
    uniqueness) — each caller supplies its own `exists` predicate so
    the scope is explicit.
    """
    if not exists(base):
        return base
    for i in range(2, max_attempts + 1):
        candidate = f'{base}{i}'
        if len(candidate) > max_length:
            # Trim the base so the suffix still fits within the limit.
            head = base[: max_length - len(str(i))]
            candidate = f'{head}{i}'
        if not exists(candidate):
            return candidate
    raise ValueError(
        f'Could not find a unique code for base {base!r} '
        f'after {max_attempts} attempts.',
    )
