"""`CanvasVocabulary` — the words the new board knows, the same as `@blacksmith/whiteboard`'s: shape kinds, colours,
text sizes, alignments, arrow ends and sides, and how much one batch may hold. The agent's tool and the checks both read
them here."""

from __future__ import annotations

from typing import ClassVar

__all__ = ['CanvasVocabulary']


class CanvasVocabulary:
    SHAPE_KINDS: ClassVar[dict[str, str]] = {
        'rect': 'a plain box',
        'rounded': 'a box with round corners, the usual choice',
        'pill': 'a start or an end',
        'ellipse': 'a state or an idea',
        'diamond': 'a yes or no question',
        'hexagon': 'an outside system',
        'parallelogram': 'what goes in or comes out',
        'database': 'a database or a store',
        'circle': 'a point, a step number or a small idea',
        'document': 'a document, a file or a report',
        'cloud': 'the internet or a cloud service',
        'person': 'a person or a role',
    }
    COLOURS: ClassVar[tuple[str, ...]] = ('gray', 'blue', 'green', 'yellow', 'orange', 'pink', 'purple')
    SIZES: ClassVar[tuple[str, ...]] = ('small', 'body', 'large', 'title', 'huge')
    ALIGNS: ClassVar[tuple[str, ...]] = ('left', 'center', 'right')
    HEADS: ClassVar[tuple[str, ...]] = ('arrow', 'circle', 'none')
    ROUTES: ClassVar[tuple[str, ...]] = ('elbow', 'straight', 'curved')
    PATTERNS: ClassVar[tuple[str, ...]] = ('solid', 'dashed', 'dotted')
    WEIGHTS: ClassVar[tuple[str, ...]] = ('thin', 'regular', 'thick')
    SIDES: ClassVar[tuple[str, ...]] = ('top', 'right', 'bottom', 'left')
    MAX_ADDED: ClassVar[int] = 300
    MAX_ID: ClassVar[int] = 64
    MAX_CELLS: ClassVar[int] = 40
    MAX_WORDS: ClassVar[int] = 4000
    MAX_TABLE_ROWS: ClassVar[int] = 40
    MAX_TABLE_COLUMNS: ClassVar[int] = 10
    MAX_STROKE_POINTS: ClassVar[int] = 2000
    MAX_STROKE_WIDTH: ClassVar[int] = 40

    @classmethod
    def described_kinds(cls) -> str:
        """The shape kinds as the agent's tool lists them."""
        return '; '.join(f'`{name}`: {use}' for name, use in cls.SHAPE_KINDS.items())
