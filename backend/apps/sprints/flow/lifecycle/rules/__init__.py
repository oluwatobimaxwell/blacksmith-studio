"""What every stage's rules share: the base rule, the limit every stage keeps, and the moves let in over it. Rules
only one stage has live in its own folder."""

from .base_rule import BaseRule
from .over_limit import OverLimit
from .stage_has_room import StageHasRoom

__all__ = ['BaseRule', 'OverLimit', 'StageHasRoom']
