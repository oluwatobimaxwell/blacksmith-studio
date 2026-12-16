"""What the sprint about to be opened has to answer to.

The widest anchor here, and the only one used before a sprint row
exists. The other three say what one already-agreed sprint is aimed
at; this one carries everything the app knows that should shape the
choice — the project, the person, where they are on the ladder, what
the last sprint came to, what they have asked for.

All of it arrives rendered. This package owns no models, so a
development plan is a block of prose, a prior sprint is a block of
prose, and the rubric is a list of lines. Which of them are present is
the app's business: the first sprint of a project has a development
plan and no prior sprint, the sixth has the reverse.
"""

from __future__ import annotations

from services.developer.planning.prompts.anchors.anchor import Anchor

__all__ = ['ProposalAnchor']


class ProposalAnchor(Anchor):
    def __init__(self, *, intent: str, sections: tuple[str, ...] = ()) -> None:
        #: One line saying what opening this sprint is in service of —
        #: the first sprint of a project, the one after a retro, a
        #: feature the apprentice picked.
        self._intent = intent.strip()
        #: Everything else, already rendered, in the order the app
        #: wants it read. Empty sections are dropped here rather than
        #: at every call site.
        self._sections = tuple(s.strip() for s in sections if s and s.strip())

    @property
    def writes_brief(self) -> bool:
        """Always. A proposal that returned no brief would be a sprint
        with a name and nothing behind it."""
        return True

    def render(self) -> str:
        lines = ['WHAT THIS SPRINT IS FOR', '', self._intent]
        for section in self._sections:
            lines.extend(['', section])
        return '\n'.join(lines)
