"""Deterministic name-match fast-path for voice routing.

Voice users address teammates by spoken name ("Tunde, what do you
think?"), not by `@slug`. The LLM router has to guess from a slug +
role list, so direct name-addressing routinely gets misrouted to
whoever the LLM thinks the topic owner is. This module catches the
addressed-by-name case before the LLM ever runs.

Constraints:

  - Whole-word match only. "Tunde" matches; "Tundes" does not.
  - Case-insensitive. "TUNDE" / "tunde" / "Tunde" all match.
  - Punctuation-tolerant. "Tunde, …" works.
  - First-appearance wins. "Tunde, what does Naledi think?" → Tunde
    (the addressed person, not the cc'd one).

The matcher is intentionally strict — no fuzzy / phonetic fallback.
Whisper's real-world mishearings of uncommon names don't cluster
within tight edit distance ("Naledi" → "Alerie" is too far for
`SequenceMatcher`), while inflections that ARE within tight edit
distance ("Tundes" vs "Tunde") would false-positive. Setting
`language: 'en'` on the transcription side and leaning on the LLM
router's enriched prompt (names + intros) handles
the cases this stage misses.
"""

from __future__ import annotations

import re
from typing import TYPE_CHECKING

if TYPE_CHECKING:
    from apps.ai.services.agent_router.candidate import AgentCandidate


def match_by_name(
    text: str, candidates: 'list[AgentCandidate]',
) -> str | None:
    """Return the slug of the first candidate whose `name` appears as
    a whole word in `text`, or `None` when no name matches."""
    if not text or not candidates:
        return None
    by_lower_name: dict[str, str] = {}
    name_parts: list[str] = []
    for c in candidates:
        name = (c.name or '').strip()
        if not name:
            continue
        key = name.lower()
        # First-registered wins on collisions — keeps behaviour stable
        # when a persona registry happens to ship duplicate names.
        if key in by_lower_name:
            continue
        by_lower_name[key] = c.slug
        name_parts.append(re.escape(name))
    if not name_parts:
        return None
    pattern = re.compile(
        r'\b(' + '|'.join(name_parts) + r')\b',
        flags=re.IGNORECASE,
    )
    found = pattern.search(text)
    if not found:
        return None
    return by_lower_name[found.group(1).lower()]
