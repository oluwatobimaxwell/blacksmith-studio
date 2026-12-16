"""`GET /api/projects/<project_id>/security/findings/?status=open`: the project's findings, worst first."""

from __future__ import annotations

from django.db.models import Case, IntegerField, Value, When
from drf_spectacular.utils import OpenApiParameter, extend_schema
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.projects.access import ProjectAccess

from apps.security.enums import FindingStatus, Severity
from apps.security.models import SecurityFinding
from apps.security.serializers import SecurityFindingSerializer

__all__ = ['SecurityFindingsView']

#: As many as the page lists; a project with more fixes these first.
LIMIT = 500
WORST_FIRST = Case(*(When(severity=severity, then=Value(Severity.rank(severity))) for severity in Severity.values), output_field=IntegerField())


class SecurityFindingsView(APIView):
    permission_classes = [IsAuthenticated]

    @extend_schema(
        parameters=[OpenApiParameter('status', str, enum=FindingStatus.values, required=False, description='Open by default.')],
        responses={200: SecurityFindingSerializer(many=True)},
    )
    def get(self, request, project_id):
        project = ProjectAccess.require_project(request.user, project_id)
        status = request.query_params.get('status') or FindingStatus.OPEN
        findings = (
            SecurityFinding.objects.filter(project=project, status=status).select_related('last_seen', 'fix_task')
            .order_by(WORST_FIRST, '-created_at')[:LIMIT]
        )
        return Response(SecurityFindingSerializer(findings, many=True).data)
