"""`MemberInsightResponse`: why a member's reading was refused, as a status and a code the app can branch on."""

from __future__ import annotations

from rest_framework.response import Response

from apps.organizations.services import MemberInsightError, MemberNotInOrg, ProjectNotOwnedByMember

__all__ = ['MemberInsightResponse']


class MemberInsightResponse:
    @staticmethod
    def of(exc: MemberInsightError) -> Response:
        """404 for a member who is not in the workspace, 403 for a project that is not theirs."""
        if isinstance(exc, MemberNotInOrg):
            return Response({'detail': exc.said, 'code': 'member_not_in_org'}, status=404)
        if isinstance(exc, ProjectNotOwnedByMember):
            return Response({'detail': exc.said, 'code': 'project_not_owned_by_member'}, status=403)
        return Response({'detail': exc.said}, status=400)
