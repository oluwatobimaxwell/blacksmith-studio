"""`CanvasChecks` — the tests a value of a board's field must pass: words, a choice from a list, a size, a length, a
yes or no, an id."""

from __future__ import annotations

import re
from collections.abc import Callable
from typing import Any

from apps.projects.artifacts.types.canvas.board_number import BoardNumber
from apps.projects.artifacts.types.canvas.canvas_vocabulary import CanvasVocabulary as Words

__all__ = ['CanvasChecks']


class CanvasChecks:
    @staticmethod
    def words(value: Any) -> bool:
        return isinstance(value, str) and len(value) <= Words.MAX_WORDS

    @staticmethod
    def one_of(choices: tuple[str, ...] | dict[str, str]) -> Callable[[Any], bool]:
        return lambda value: value in choices

    @staticmethod
    def colour(value: Any) -> bool:
        """One of the board's colours by name, or a custom one by its code, as `#3b82f6`."""
        return value in Words.COLOURS or (
            isinstance(value, str) and re.fullmatch(r'#[0-9a-fA-F]{6}', value) is not None
        )

    @staticmethod
    def size(value: Any) -> bool:
        return value in Words.SIZES or (BoardNumber.is_one(value) and 6 <= float(value) <= 200)

    @staticmethod
    def length(value: Any) -> bool:
        return BoardNumber.is_one(value) and 0 < float(value) <= 20000

    @staticmethod
    def lengths(value: Any) -> bool:
        """A table's column widths: a list of lengths, one a column, within the table limits."""
        return (
            isinstance(value, list)
            and 0 < len(value) <= Words.MAX_TABLE_COLUMNS
            and all(CanvasChecks.length(each) for each in value)
        )

    @staticmethod
    def percent(value: Any) -> bool:
        return BoardNumber.is_one(value) and 0 <= float(value) <= 100

    @staticmethod
    def table_rows(value: Any) -> bool:
        """Rows of a table: a list of rows, each a list of cells' words, within the table limits."""
        return (
            isinstance(value, list)
            and 0 < len(value) <= Words.MAX_TABLE_ROWS
            and all(
                isinstance(row, list)
                and 0 < len(row) <= Words.MAX_TABLE_COLUMNS
                and all(CanvasChecks.words(cell) for cell in row)
                for row in value
            )
        )

    @staticmethod
    def points(value: Any) -> bool:
        """A pen stroke's points, `[dx, dy, dx, dy, …]` from where it starts: at least two, within the limit."""
        return (
            isinstance(value, list)
            and 4 <= len(value) <= 2 * Words.MAX_STROKE_POINTS
            and len(value) % 2 == 0
            and all(BoardNumber.is_one(each) and abs(float(each)) <= 20000 for each in value)
        )

    @staticmethod
    def pen_width(value: Any) -> bool:
        return BoardNumber.is_one(value) and 0 < float(value) <= Words.MAX_STROKE_WIDTH

    @staticmethod
    def yes_or_no(value: Any) -> bool:
        return isinstance(value, bool)

    @staticmethod
    def element_id(value: Any) -> bool:
        return isinstance(value, str) and 0 < len(value) <= Words.MAX_ID

    @staticmethod
    def listed(choices: tuple[str, ...] | dict[str, str]) -> str:
        """The choices as a refusal names them."""
        return 'one of ' + ', '.join(f'`{choice}`' for choice in choices)
