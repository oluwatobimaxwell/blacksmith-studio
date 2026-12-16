from __future__ import annotations

from dataclasses import dataclass


@dataclass(frozen=True)
class AgentCandidate:
    slug: str
    name: str
    role: str
    intro: str

    @classmethod
    def from_persona(cls, slug: str, persona) -> 'AgentCandidate':
        return cls(
            slug=slug,
            name=persona.name,
            role=persona.role,
            intro=persona.intro,
        )
