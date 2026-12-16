"""Project-wide pagination class.

DRF's stock `PageNumberPagination` ships a response envelope with
`count`/`next`/`previous`/`results` only — clients then have to
compute `total_pages` and reverse-engineer the current page from the
`next`/`previous` URLs. We add `page`, `page_size`, and `total_pages`
directly so the frontend can render pagination controls without any
arithmetic.
"""

from __future__ import annotations

from collections import OrderedDict

from rest_framework.pagination import PageNumberPagination
from rest_framework.response import Response


class StandardPageNumberPagination(PageNumberPagination):
    """Extends the default paginator with ready-to-render meta fields.

    Accepts `?page_size=` from the client so callers can tune the
    page length (capped at `max_page_size` to keep responses bounded).
    Without the query param the default `PAGE_SIZE` from settings
    (currently 20) is used.
    """

    # Tell DRF to honour `?page_size=` from the URL. The class-level
    # `page_size` attribute is overridden by the request param when
    # this is set; we cap it so a client can't ask for 100k rows.
    page_size_query_param = 'page_size'
    max_page_size = 100

    def get_paginated_response(self, data) -> Response:
        page = self.page
        return Response(
            OrderedDict(
                [
                    ('count', page.paginator.count),
                    ('total_pages', page.paginator.num_pages),
                    ('page', page.number),
                    ('page_size', self.get_page_size(self.request)),
                    ('next', self.get_next_link()),
                    ('previous', self.get_previous_link()),
                    ('results', data),
                ]
            )
        )

    def get_paginated_response_schema(self, schema):
        # Mirror the runtime envelope in the OpenAPI spec so the
        # generated TS client sees the new fields.
        return {
            'type': 'object',
            'required': ['count', 'total_pages', 'page', 'page_size', 'results'],
            'properties': {
                'count': {'type': 'integer', 'example': 123},
                'total_pages': {'type': 'integer', 'example': 7},
                'page': {'type': 'integer', 'example': 1},
                'page_size': {'type': 'integer', 'example': 20},
                'next': {
                    'type': 'string', 'nullable': True, 'format': 'uri',
                    'example': 'http://api.example.org/accounts/?page=4',
                },
                'previous': {
                    'type': 'string', 'nullable': True, 'format': 'uri',
                    'example': 'http://api.example.org/accounts/?page=2',
                },
                'results': schema,
            },
        }
