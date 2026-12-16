from __future__ import annotations

from services.developer.checkout_lock import CheckoutLock

__all__ = ['ScaffoldLock']

#: Longer than the sandbox build may run, so it only expires under a worker that was killed.
TTL_SECONDS = 1000


class ScaffoldLock(CheckoutLock):
    """One worker at a time writes a project's starter code: two clear each other's files as they go."""

    KEY_TEMPLATE = 'scaffold:lock:{project_id}'

    def __init__(self, project_id, **options) -> None:
        super().__init__(project_id, **{'ttl_seconds': TTL_SECONDS, **options})
