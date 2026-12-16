"""`SharedItemsPagination` — `?limit=` + `?offset=` for the side-panel
listings: shared files, drawn views.

Bounded by default, so a caller that omits `limit` gets a page rather
than the whole history behind the panel.
"""

from rest_framework.pagination import LimitOffsetPagination

__all__ = ['SharedItemsPagination']


class SharedItemsPagination(LimitOffsetPagination):
    default_limit = 20
    max_limit = 100
