"""`GET, POST /api/projects/<project_id>/security/scans/`: the project's recent scans, and scanning it now."""

from __future__ import annotations

from drf_spectacular.utils import extend_schema
from rest_framework import status
from rest_framework.exceptions import ValidationError
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.projects.access import ProjectAccess

from apps.security.enums import ScanStatus, ScanTrigger
from apps.security.models import SecurityScan
from apps.security.serializers import SecurityScanSerializer
from apps.security.services import SecurityScans

__all__ = ['SecurityScansView']

#: As many finished scans as the page's trend draws.
RECENT = 30


class SecurityScansView(APIView):
    """Anyone on the project may read them, and ask for one; a scan already under way answers instead of a second."""

    permission_classes = [IsAuthenticated]

    @extend_schema(responses={200: SecurityScanSerializer(many=True)})
    def get(self, request, project_id):
        project = ProjectAccess.require_project(request.user, project_id)
        scans = SecurityScan.objects.filter(project=project, status=ScanStatus.DONE)[:RECENT]
        return Response(SecurityScanSerializer(scans, many=True).data)

    @extend_schema(request=None, responses={202: SecurityScanSerializer})
    def post(self, request, project_id):
        project = ProjectAccess.require_project(request.user, project_id)
        scan = SecurityScans().request(project, trigger=ScanTrigger.MANUAL)
        if scan is None:
            raise ValidationError({'detail': 'Connect a repository to this project first, so there is code to scan.'})
        return Response(SecurityScanSerializer(scan).data, status=status.HTTP_202_ACCEPTED)
