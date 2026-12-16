"""What the CLI can be asked to write.

`GET /api/scaffold/stacks/`  the shapes, the backends, the frontends

Mounted apart from the catalogue because it is not about road maps:
the empty-repository route asks the same question with no road map
anywhere near it, and an endpoint under `/api/blueprints/` would have
read as though starter code were a thing only a road map has.

Static, in the sense that it answers from `ScaffoldSpec` rather than
from the database. It is an endpoint anyway rather than a constant
shipped in the bundle, so that the day the CLI grows a framework the
clients already deployed start offering it.
"""

from __future__ import annotations

from drf_spectacular.utils import extend_schema
from rest_framework.permissions import IsAuthenticated
from rest_framework.request import Request
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.scaffolds.serializers import ScaffoldOptionsSerializer
from apps.scaffolds.services import ScaffoldSpec

__all__ = ['ScaffoldOptionsView']


class ScaffoldOptionsView(APIView):
    permission_classes = [IsAuthenticated]

    @extend_schema(
        operation_id='scaffold_stacks_retrieve',
        responses={200: ScaffoldOptionsSerializer},
    )
    def get(self, request: Request) -> Response:
        return Response(ScaffoldOptionsSerializer(ScaffoldSpec.options()).data)
