"""The two closed vocabularies a plan answers in.

Ours, not the app's. `apps/sprints` has `TaskDomain` and
`TaskPriority`, and this package has no business importing a Django
model — so the words are restated here and the app maps them at the
boundary, the way `review/severity.py` restates a scale the reviewer
needs without importing the comment table.

The strings are deliberately identical to the app's, so the map is an
identity and a drift between the two is a failing test rather than a
silent mistranslation.
"""

from __future__ import annotations

from enum import StrEnum

__all__ = ['Domain', 'Priority']


class Domain(StrEnum):
    """The lens a ticket is written in.

    Eight are disciplines a project can name and somebody can be
    staffed as; four are lenses nobody is staffed as. `GENERIC` is a
    deliberate choice for work that fits none of the others — never a
    default for "did not decide"."""

    FRONTEND = 'frontend'
    BACKEND = 'backend'
    FULLSTACK = 'fullstack'
    DATABASE = 'database'
    ML = 'ml'
    MOBILE = 'mobile'
    AI_ENGINEERING = 'ai_engineering'
    QA = 'qa'
    DESIGN = 'design'
    DEVOPS = 'devops'
    SECURITY = 'security'
    GENERIC = 'generic'


class Priority(StrEnum):
    LOW = 'low'
    MEDIUM = 'medium'
    HIGH = 'high'
