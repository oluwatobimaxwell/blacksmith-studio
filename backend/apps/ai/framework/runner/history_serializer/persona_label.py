"""`PersonaLabel` — agent slug → the name a reader would recognise.

Wanted in two places that label the same turns for different readers:
`AuthorAttributor` prefixes a live channel turn, and
`TranscriptRenderer` names the speaker in a stretch being folded. Both
have to resolve a slug the same way or the same agent would appear
under two names either side of a compaction boundary.

The registry lookup is deferred to call time: the agent package
imports models, which reach back here, so a module-level import would
close the loop.
"""

from __future__ import annotations


class PersonaLabel:
    @staticmethod
    def for_slug(agent_slug: str) -> str:
        """Falls back to a capitalised slug when the registry can't
        resolve it (agent seed pending, slug typo), so the model still
        sees a distinct label rather than a blank."""
        slug = (agent_slug or '').strip()
        if not slug:
            return ''
        try:
            from apps.ai.utils.agent_identity import persona_for
            return persona_for(slug).name
        except Exception:
            return slug.capitalize()
