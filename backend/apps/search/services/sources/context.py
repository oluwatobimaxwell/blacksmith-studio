"""What every source is given.

The project is passed as an object, not an id: it was resolved through
`ProjectAccess`, so holding it *is* the proof the caller may read what
hangs off it. A source that took an id would have to re-check, and one
that forgot would leak.
"""

from __future__ import annotations

from dataclasses import dataclass, field
from typing import Any


@dataclass(frozen=True)
class SearchContext:
    user: Any
    project: Any
    #: Per-request scratch for answers a source would otherwise
    #: recompute. Every source's `scoped()` runs three times per search
    #: — once for the lexical leg, once for the vector leg, once to
    #: hydrate — so anything derived from `(user, project)` alone is
    #: asked three times unless it is parked here. Excluded from
    #: equality: it is a cache, not part of what the context *is*.
    cache: dict[str, Any] = field(
        default_factory=dict, compare=False, repr=False,
    )
    #: Present only when the query embedded successfully. Sources skip
    #: their vector leg when it is None, which is what makes the whole
    #: search degrade to lexical rather than fail.
    vector: list[float] | None = None
