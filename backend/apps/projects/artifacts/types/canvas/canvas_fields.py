"""`CanvasFields` — every field an element of the new board may have, by name. An element type lists which of them it
takes; this says what each one takes."""

from __future__ import annotations

from typing import ClassVar

from apps.projects.artifacts.types.canvas.canvas_checks import CanvasChecks as Is
from apps.projects.artifacts.types.canvas.canvas_field import CanvasField
from apps.projects.artifacts.types.canvas.canvas_vocabulary import CanvasVocabulary as Words

__all__ = ['CanvasFields']


class CanvasFields:
    _fields: ClassVar[dict[str, CanvasField]] = {
        field.name: field
        for field in (
            CanvasField('kind', Is.one_of(Words.SHAPE_KINDS), Is.listed(Words.SHAPE_KINDS)),
            CanvasField('color', Is.colour, f'{Is.listed(Words.COLOURS)}, or a code such as `#3b82f6`'),
            CanvasField(
                'text',
                Is.words,
                'its words, as text, with `**bold**`, `*italic*`, `++underlined++`, `~~struck~~` and `` `code` `` marks, links as `[words](https://…)`, coloured words as `{c:blue}words{/c}` (a colour name or a code such as `#3b82f6`), and lines starting `- ` or `1. ` for lists; marks may nest',
            ),
            CanvasField('title', Is.words, "the group's title, as text"),
            CanvasField('label', Is.words, "the arrow's words, as text"),
            CanvasField('size', Is.size, f'{Is.listed(Words.SIZES)}, or pixels from 6 to 200'),
            CanvasField('textAlign', Is.one_of(Words.ALIGNS), Is.listed(Words.ALIGNS)),
            CanvasField('wrap', Is.length, 'the width its words wrap at, in pixels'),
            CanvasField(
                'tint',
                Is.percent,
                'how strong its fill is, from 0 for the page to 100 for the whole colour; left out, a soft tint',
            ),
            CanvasField('hollow', Is.yes_or_no, '`true` for an outline with no fill'),
            CanvasField('w', Is.length, 'a width in pixels'),
            CanvasField('h', Is.length, 'a height in pixels'),
            CanvasField('locked', Is.yes_or_no, '`true` to keep people from moving it'),
            CanvasField('from', Is.element_id, 'the id of the element it starts at'),
            CanvasField('to', Is.element_id, 'the id of the element it ends at'),
            CanvasField('fromSide', Is.one_of(Words.SIDES), Is.listed(Words.SIDES)),
            CanvasField('toSide', Is.one_of(Words.SIDES), Is.listed(Words.SIDES)),
            CanvasField('head', Is.one_of(Words.HEADS), Is.listed(Words.HEADS)),
            CanvasField('route', Is.one_of(Words.ROUTES), Is.listed(Words.ROUTES)),
            CanvasField('pattern', Is.one_of(Words.PATTERNS), Is.listed(Words.PATTERNS)),
            CanvasField('weight', Is.one_of(Words.WEIGHTS), Is.listed(Words.WEIGHTS)),
            CanvasField('animated', Is.yes_or_no, '`true` for dashes flowing along it'),
            CanvasField(
                'rows',
                Is.table_rows,
                f'a list of rows, the first the header, each a list of up to {Words.MAX_TABLE_COLUMNS} cells of text, '
                f'at most {Words.MAX_TABLE_ROWS} rows',
            ),
            CanvasField(
                'points',
                Is.points,
                f'its points as `[dx, dy, dx, dy, …]` in pixels from its `x` and `y`, from 2 to '
                f'{Words.MAX_STROKE_POINTS} points',
            ),
            CanvasField('width', Is.pen_width, f"the pen's width in pixels, up to {Words.MAX_STROKE_WIDTH}"),
            CanvasField(
                'widths',
                Is.lengths,
                "a table's column widths in pixels, one a column from the left; a column left out keeps its width",
            ),
        )
    }

    @classmethod
    def of(cls, name: str) -> CanvasField | None:
        return cls._fields.get(name)
