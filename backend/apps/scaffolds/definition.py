"""`ScaffoldDefinition`: what the CLI is told to write."""

from __future__ import annotations

from dataclasses import dataclass

__all__ = ['ScaffoldDefinition']


@dataclass(frozen=True)
class ScaffoldDefinition:
    """What `blacksmith init` should write into their empty repository.

    Generated rather than copied. A forked template carries the
    upstream's history and a "forked from" banner on work they will
    show people, and it cannot be parameterised — the CLI can name the
    project after theirs and leave out what this road map does not
    need.

    `with_ai_skills` passes `--ai`, which writes `CLAUDE.md` and
    `.claude/`. It stays on because the CLI has no `--no-ai`: without the
    flag it stops on the prompt and writes nothing. `ScaffoldRunner`
    leaves those files out of an apprentice's repository.
    """

    #: Every shape this product can honestly be built in, in the CLI's
    #: own words — `fullstack`, `backend`, `frontend` — the first being
    #: what the road map assumes.
    #:
    #: A list rather than one value because the same product is a
    #: different piece of work depending on how much of it you build,
    #: and only the apprentice knows which they want. A road map whose
    #: sprints cannot survive losing a half names one, and then the
    #: choice at selection is a confirmation instead of a decision.
    project_types: tuple[str, ...] = ('fullstack',)
    with_ai_skills: bool = True
    #: One of the CLI's theme colours, or blank for its default.
    theme_color: str = ''

    @property
    def project_type(self) -> str:
        """What it is unless they say otherwise."""
        return self.project_types[0]

    def offers(self, project_type: str) -> bool:
        return project_type in self.project_types
