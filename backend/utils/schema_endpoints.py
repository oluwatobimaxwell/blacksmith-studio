"""`first_of_each`: the API schema lists an address once, as the view that answers it.

Experience takes over some of Studio's addresses by routing its own views ahead of them, so a path can come twice.
"""

from __future__ import annotations

__all__ = ['first_of_each']


def first_of_each(endpoints: list[tuple], **kwargs) -> list[tuple]:
    seen = {}
    for endpoint in endpoints:
        path, _, method, _ = endpoint
        seen.setdefault((path, method), endpoint)
    return list(seen.values())
