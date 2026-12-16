"""`CanvasLook` — the fields an element of the new board keeps, each for the types that take it: what the agent gives
when it adds one and when it changes one. The server refuses a field its type does not take."""

from __future__ import annotations

from typing import Annotated, Literal

from pydantic import Field, StringConstraints

from apps.projects.artifacts.types.canvas.canvas_vocabulary import CanvasVocabulary as Words
from studio.agent.tools.base import ToolArguments

__all__ = ['CanvasLook']

#: A colour of one's own by its code, as people pick in the board's colour picker.
ColourCode = Annotated[str, StringConstraints(pattern=r'^#[0-9a-fA-F]{6}$')]


class CanvasLook(ToolArguments):
    kind: Literal[*Words.SHAPE_KINDS] | None = Field(
        default=None, description=f'For a shape, its outline: {Words.described_kinds()}.'
    )
    color: Literal[*Words.COLOURS] | ColourCode | None = Field(
        default=None,
        description='For a shape, note, container, table, arrow or stroke: a colour by name, or any colour by its code '
        'such as `#3b82f6`. Give each colour one meaning on the board.',
    )
    tint: float | None = Field(
        default=None,
        ge=0,
        le=100,
        description='The alpha of the fill of a shape, note, container or table header, from 0 (see-through, the page '
        'shows) to 100 (solid, no transparency, the whole colour). Left out, a soft tint. Set it on every element to '
        'make fills solid or lighter.',
    )
    text: str | None = Field(
        default=None,
        description='The words of a shape, text or note, a few words a box; `**Name**` then a plain detail line reads '
        'best. Marks: `**bold**`, `*italic*`, `++underlined++`, `~~struck~~`, `` `code` ``, links as '
        '`[words](https://…)`, coloured words as `{c:blue}words{/c}` (a colour name or code), and lines starting '
        '`- ` or `1. ` for lists.',
    )
    title: str | None = Field(default=None, description="A container's title.")
    rows: list[list[str]] | None = Field(
        default=None, description="A table's rows, the first the header, each a list of its cells' words."
    )
    widths: list[float] | None = Field(
        default=None, description="A table's column widths in pixels, from the left; left out, even columns."
    )
    label: str | None = Field(default=None, description="An arrow's words: a verb or two.")
    size: Literal[*Words.SIZES] | float | None = Field(
        default=None, description="How big the words are: `title` for the board's title, `body` otherwise."
    )
    textAlign: Literal[*Words.ALIGNS] | None = Field(default=None, description='How its words line up.')
    wrap: float | None = Field(
        default=None, description='For a text: the width in pixels its words wrap at, such as 720 for a summary.'
    )
    hollow: bool | None = Field(default=None, description='For a shape: an outline with no fill.')
    w: float | None = Field(default=None, description='Width in pixels of a shape, note or container.')
    h: float | None = Field(default=None, description='Height in pixels of a shape, note or container.')
    points: list[float] | None = Field(
        default=None,
        description='For a stroke: its points as `[dx, dy, dx, dy, …]` in pixels from its `x` and `y`, at least two.',
    )
    width: float | None = Field(default=None, gt=0, le=40, description="For a stroke: the pen's width in pixels.")
    locked: bool | None = Field(default=None, description='Keeps people from moving it.')
    from_: str | None = Field(default=None, alias='from', description='For an arrow: the id it starts at.')
    to: str | None = Field(default=None, description='For an arrow: the id it ends at.')
    fromSide: Literal[*Words.SIDES] | None = Field(
        default=None, description='For an arrow: the side it leaves by; left out, the side facing the other end.'
    )
    toSide: Literal[*Words.SIDES] | None = Field(default=None, description='For an arrow: the side it enters by.')
    head: Literal[*Words.HEADS] | None = Field(default=None, description="What an arrow's end is; `arrow` by default.")
    route: Literal[*Words.ROUTES] | None = Field(
        default=None,
        description='For an arrow: how it runs; `elbow` in right angles by default, `curved` for a loose link.',
    )
    pattern: Literal[*Words.PATTERNS] | None = Field(
        default=None, description='For an arrow: `dashed` for what is optional or later, `dotted` for what is implied.'
    )
    weight: Literal[*Words.WEIGHTS] | None = Field(
        default=None, description='For an arrow: `thin` by default; `thick` for the main path through the diagram.'
    )
    animated: bool | None = Field(
        default=None,
        description='For an arrow: dashes flowing along it, for data or requests that move. Use sparingly.',
    )
