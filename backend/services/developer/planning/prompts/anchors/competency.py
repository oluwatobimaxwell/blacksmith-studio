"""Nothing agreed yet — propose the sprint.

The one anchor that has to say what a sprint is *not* for. An agent
asked to plan from a codebase alone plans what the codebase needs:
refactors, coverage, dependency bumps. All defensible, none of it
necessarily the next thing this apprentice should learn.

So the competency is not optional here. The code says what is
possible; the curriculum says what is next; the sprint is where they
meet.
"""

from __future__ import annotations

from services.developer.planning.prompts.anchors.anchor import Anchor

__all__ = ['CompetencyAnchor']


class CompetencyAnchor(Anchor):
    def __init__(self, competency: str, *, standing: str = '') -> None:
        #: What this sprint is meant to teach, named.
        self._competency = competency.strip()
        #: Where the apprentice already is — what they have shipped,
        #: what they have not owned yet. Rendered by the app.
        self._standing = standing.strip()

    @property
    def writes_brief(self) -> bool:
        return True

    def render(self) -> str:
        lines = [
            'WHAT THIS SPRINT IS FOR',
            '',
            'No brief exists yet — write one.',
            '',
            f'The competency this sprint is meant to build: '
            f'{self._competency}.',
        ]
        if self._standing:
            lines.extend(['', self._standing])
        lines.extend([
            '',
            'The code says what is possible; the competency says what '
            'is next; the sprint is where they meet. Do not plan what '
            'the repository happens to need — refactors, coverage, '
            'upgrades — unless it serves that competency. A sprint '
            'that improves the codebase and teaches nothing has '
            'failed.',
        ])
        return '\n'.join(lines)
