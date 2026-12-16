"""One ticket, written rather than outlined.

The difference from what came before is the point of this package.
Drafting used to produce a title and a sentence, and a separate call
per task filled in the brief afterwards — so every brief was written
by something that had seen one title and none of the other seven.
`description` arrives complete here, from a pass that saw the whole
sprint.
"""

from __future__ import annotations

import re
from typing import Any

from pydantic import BaseModel, ConfigDict, field_validator

#: The roster writes a person as `Name [handle]`. Asked for the handle,
#: a model returns the whole thing about as often as the bare one.
_BRACKETED = re.compile(r'\[([^\[\]]+)\]\s*$')

from services.developer.planning.plan.kinds import Domain, Priority

__all__ = ['PlannedTask']


class PlannedTask(BaseModel):
    model_config = ConfigDict(extra='ignore', frozen=True)

    #: The one-line user-facing outcome.
    title: str
    #: The full PM brief, in markdown: the user problem, why it
    #: matters, and what done looks like from the user's side. Never
    #: the implementation — an engineer picking this up reads the code
    #: themselves.
    description: str
    domain: Domain
    priority: Priority = Priority.MEDIUM

    #: Other lenses this touches. Ordering carries no meaning.
    secondary_domains: list[Domain] = []
    #: Who takes it, by the handle the team block gave. Empty when
    #: nobody was staffed to give it to — the app decides what to do
    #: with an unassigned ticket, and refusing the whole plan over one
    #: is not it.
    assignee: str = ''
    #: Free-form, for the board's filters.
    tags: list[str] = []
    #: Where it sits in the sequence the planner intended. A sprint
    #: whose tickets build on each other is the thing per-task writing
    #: could not produce, so the order is part of the answer.
    order: int = 0

    @field_validator('domain', 'priority', mode='before')
    @classmethod
    def _known_word(cls, value: Any) -> Any:
        """The schema says which words are allowed. It cannot say what
        to do about the casing and whitespace a model sometimes adds
        around them."""
        return value.strip().lower() if isinstance(value, str) else value

    @field_validator('assignee', mode='before')
    @classmethod
    def _bare_handle(cls, value: Any) -> Any:
        """`Sam [2]` and `2` both mean the second member. The roster is
        rendered one way and read back another, and a plan that named
        everybody correctly should not lose every assignment to the
        difference."""
        if not isinstance(value, str):
            return value
        match = _BRACKETED.search(value.strip())
        return (match.group(1) if match else value).strip()

    @field_validator('secondary_domains', mode='before')
    @classmethod
    def _known_words(cls, value: Any) -> Any:
        if not isinstance(value, list):
            return value
        return [v.strip().lower() if isinstance(v, str) else v for v in value]
