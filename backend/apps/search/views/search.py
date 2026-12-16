"""`GET /api/search/` — federated search across one project."""

from __future__ import annotations

from drf_spectacular.utils import OpenApiParameter, extend_schema
from rest_framework.exceptions import ValidationError
from rest_framework.permissions import IsAuthenticated
from rest_framework.request import Request
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.projects.access import ProjectAccess

from apps.search.serializers import SearchResponseSerializer
from apps.search.services import ProjectSearchService

MAX_LIMIT = 60
DEFAULT_LIMIT = 30
SORTS = ('relevance', 'recent')
WINDOWS = ('24h', '7d', '30d', '90d')


class SearchView(APIView):
    """One query across every kind of object in a project.

    Scoped to a project, always. `project_id` names where the caller
    is; `ProjectAccess.require_project` decides whether they may be
    there, and answers "no such project" and "not yours" identically —
    which of the two it is, is not theirs to learn.
    """

    permission_classes = [IsAuthenticated]
    search_service = ProjectSearchService()

    @extend_schema(
        operation_id='search_retrieve',
        parameters=[
            OpenApiParameter(
                'project_id', str, OpenApiParameter.QUERY, required=True,
                description='The project to search. The caller must be an '
                            'active member.',
            ),
            OpenApiParameter(
                'q', str, OpenApiParameter.QUERY, required=True,
                description='The query. Reads for meaning as well as '
                            'wording — a result may share none of these '
                            'words and still be the best answer.',
            ),
            OpenApiParameter(
                'family', str, OpenApiParameter.QUERY,
                description='Repeatable. work | knowledge | conversation | '
                            'people | learning | places.',
            ),
            OpenApiParameter(
                'kind', str, OpenApiParameter.QUERY,
                description='Repeatable. Narrower than `family`.',
            ),
            OpenApiParameter(
                'window', str, OpenApiParameter.QUERY,
                description=f'Recency filter. One of {", ".join(WINDOWS)}.',
            ),
            OpenApiParameter(
                'sort', str, OpenApiParameter.QUERY,
                description='relevance (default) | recent.',
            ),
            OpenApiParameter(
                'limit', int, OpenApiParameter.QUERY,
                description=f'Rows returned. Default {DEFAULT_LIMIT}, '
                            f'max {MAX_LIMIT}. `total` reports the full count.',
            ),
        ],
        responses={200: SearchResponseSerializer},
    )
    def get(self, request: Request) -> Response:
        params = request.query_params
        project_id = params.get('project_id')
        if not project_id:
            raise ValidationError(
                {'project_id': 'This query parameter is required.'},
            )
        project = ProjectAccess.require_project(request.user, project_id)

        result = self.search_service.search(
            user=request.user,
            project=project,
            query=params.get('q', ''),
            families=params.getlist('family') or None,
            kinds=params.getlist('kind') or None,
            window=self._window(params.get('window')),
            sort=self._sort(params.get('sort')),
            limit=self._limit(params.get('limit')),
        )
        return Response({
            'hits': [hit.as_dict() for hit in result.hits],
            'total': result.total,
            'facets': result.facets,
            'strategy': result.strategy,
            'took_ms': result.took_ms,
        })

    @staticmethod
    def _sort(value: str | None) -> str:
        return value if value in SORTS else 'relevance'

    @staticmethod
    def _window(value: str | None) -> str | None:
        return value if value in WINDOWS else None

    @staticmethod
    def _limit(value: str | None) -> int:
        try:
            requested = int(value) if value else DEFAULT_LIMIT
        except (TypeError, ValueError):
            return DEFAULT_LIMIT
        return max(1, min(requested, MAX_LIMIT))
