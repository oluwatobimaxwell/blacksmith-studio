"""A link's preview, for its card in a chat: `GET /search/link/?url=`."""

from __future__ import annotations

from drf_spectacular.utils import OpenApiParameter, extend_schema
from rest_framework.permissions import IsAuthenticated
from rest_framework.request import Request
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.search.serializers import LinkSearchQuerySerializer, LinkSearchResultSerializer
from apps.search.services import LinkSearch


class LinkSearchView(APIView):
    """Anyone signed in. A page with nothing to show, or one that cannot be read, is a preview of null, not an error."""

    permission_classes = [IsAuthenticated]

    @extend_schema(
        operation_id='search_link_retrieve',
        parameters=[OpenApiParameter('url', str, required=True)],
        responses={200: LinkSearchResultSerializer},
    )
    def get(self, request: Request) -> Response:
        query = LinkSearchQuerySerializer(data=request.query_params)
        query.is_valid(raise_exception=True)
        preview = LinkSearch().of(query.validated_data['url'])
        return Response(LinkSearchResultSerializer({'preview': preview}).data)
