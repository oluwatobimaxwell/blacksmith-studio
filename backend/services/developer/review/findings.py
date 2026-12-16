"""The shape Claude Code is held to.

Passed to the agent as a JSON schema, which the CLI enforces before
the answer reaches us — so this is a contract, not a parser. The
validation left here is for the two things a schema cannot express:
that a severity word maps to our scale, and that a finding names a
real place in the code.

The fields are chosen for who reads them. `failure_scenario` forces a
finding to be concrete — a claim that cannot describe how it breaks is
usually not a finding. `things_to_learn` is the point of the product:
the author is an apprentice, and a review that only says what is wrong
teaches less than one that says what to go and read.

`things_to_learn` is prose rather than a structured list of links,
because what it has to carry is an explanation and a link is only part
of one. A senior engineer does not hand you a bibliography; they tell
you why the thing is wrong and mention where to read more, in the same
breath. GitHub renders markdown, so a link written inline is clickable
without us modelling it.
"""

from __future__ import annotations

from typing import Any

from pydantic import BaseModel, ConfigDict, field_validator

from services.developer.review.severity import Severity

__all__ = ['Finding', 'FindingsResponse']


class Finding(BaseModel):
    model_config = ConfigDict(extra='ignore', frozen=True)

    #: Repository-relative, and a line on the new side of the change.
    #: Both are what GitHub needs to anchor a comment.
    file: str
    line: int
    severity: Severity

    #: One sentence: what is wrong.
    summary: str
    #: Concrete inputs or state, and what goes wrong as a result.
    failure_scenario: str
    #: The technical reason this is wrong, explained to a peer, with
    #: the documentation linked inline. Not the fix — working that out
    #: from the reason is the part that teaches.
    things_to_learn: str = ''

    @field_validator('severity', mode='before')
    @classmethod
    def _coerce_severity(cls, value: Any) -> Severity:
        """The agent answers with a word; the schema cannot say that
        the word has to be one of ours."""
        # `Severity` is an `IntEnum`, so a member arrives as an int
        # and `Severity(member) is member`.
        if isinstance(value, int):
            return Severity(value)
        if isinstance(value, str):
            return Severity.parse(value)
        raise ValueError(f'invalid severity: {value!r}')


class FindingsResponse(BaseModel):
    summary: str
    findings: list[Finding]
