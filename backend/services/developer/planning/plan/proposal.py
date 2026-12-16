"""What a sprint is going to be, before anyone writes a ticket.

The other half of `SprintPlan`. A sprint is opened in two passes —
what it is, then what it takes — and this is the first: a name, the
outcome in a line, and the brief every later ticket ladders up to.

Two passes rather than one because the second is written against a
brief somebody may have edited, and because a proposal is the thing an
apprentice reads and argues with. Collapsing them would make the brief
a by-product of ticket writing rather than the thing the tickets
answer to.

No dates. The window is arithmetic over the apprentice's availability
and the app already computes it; asking a model for it produced a
field that had to be checked against the answer we already had.
"""

from __future__ import annotations

from typing import Any

from pydantic import BaseModel, ConfigDict, Field, field_validator

from services.developer.planning.plan.evidence import Evidence

__all__ = ['SprintProposal']

#: Long enough to be a requirements doc, short enough that nobody
#: pastes the codebase into it. Matches what the two prompts asked for
#: before this moved into the sandbox.
MIN_BRIEF_CHARS = 200


class SprintProposal(BaseModel):
    model_config = ConfigDict(extra='ignore', frozen=True)

    #: What the sprint is called, in the apprentice's language. Not a
    #: code — the app assigns that.
    name: str
    #: One line: the outcome, not the activity.
    goal: str
    #: The rung this sprint is pitched at. The app defaults it to the
    #: project's own level; a stretch sprint says so here.
    level: int = Field(default=0, ge=0, le=5)
    #: The requirements doc. Markdown.
    brief: str
    #: The files that shaped it. Never persisted on a sprint.
    evidence: list[Evidence] = []

    @field_validator('name', 'goal', 'brief')
    @classmethod
    def _said(cls, value: str) -> str:
        text = value.strip()
        if not text:
            raise ValueError('a proposal with a blank field is not a proposal')
        return text

    @classmethod
    def schema_for(cls) -> dict[str, Any]:
        """The schema the agent is held to.

        The brief's floor is in the contract rather than the prompt for
        the reason `SprintPlan.schema_for` gives about ticket counts: a
        model talked out of a one-paragraph brief still writes one
        sometimes, and the CLI refusing it costs nothing.
        """
        schema = cls.model_json_schema()
        schema['properties']['brief']['minLength'] = MIN_BRIEF_CHARS
        return schema

    @property
    def level_or_none(self) -> int | None:
        """`None` rather than zero for the app's default. A sprint at
        L0 is not a thing, so zero is how the schema spells "I did not
        choose one" without a nullable field."""
        return self.level or None
