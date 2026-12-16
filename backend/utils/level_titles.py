"""`LevelTitles` — each developer level by the title people know from hiring, Intern to Lead.

The frontend's `common/utils/level.ts` names them the same way; change both together.
"""

from __future__ import annotations

__all__ = ['LevelTitles']


class LevelTitles:
    NAMES: dict[int, str] = {1: 'Intern', 2: 'Junior', 3: 'Mid-level', 4: 'Senior', 5: 'Lead'}
    TOP = max(NAMES)

    @classmethod
    def of(cls, level: int) -> str:
        """"Mid-level" for 3; "Level 6" for a level with no title."""
        return cls.NAMES.get(level, f'Level {level}')

    @classmethod
    def requirement(cls, level: int) -> str:
        """A minimum level as a requirement reads: "Mid-level or above", or just "Lead" at the top."""
        return cls.of(level) if level >= cls.TOP else f'{cls.of(level)} or above'
