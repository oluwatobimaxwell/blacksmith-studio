"""Profile + stats endpoints: GET/PATCH me, GET me/stats."""

from __future__ import annotations

import uuid
from dataclasses import asdict

from drf_spectacular.utils import OpenApiParameter, extend_schema
from rest_framework.decorators import action
from rest_framework.exceptions import PermissionDenied, ValidationError
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response

from apps.users.serializers import UserSerializer, UserStatsSerializer, UserSummarySerializer
from apps.users.services import UserStatsService, UserSummaryService

ORGANIZATION_ID_PARAM = OpenApiParameter(
    'organization_id', str, OpenApiParameter.QUERY,
    description=(
        'Optional workspace id. When set, the counts cover '
        'that workspace only, which is what the '
        'workspace home shows. Only the caller\'s own work is '
        'ever counted, so no membership check is needed.'
    ),
    required=False,
)


class ProfileMixin:
    user_serializer = UserSerializer
    summary_serializer = UserSummarySerializer
    summary_service = UserSummaryService

    @extend_schema(
        methods=['GET'],
        responses={200: UserSerializer},
        description='Get the current authenticated user profile.',
        tags=['auth'],
    )
    @extend_schema(
        methods=['PATCH'],
        request=UserSerializer,
        responses={200: UserSerializer},
        description=(
            'Update the current user: their name, and their photo, set by '
            'the `profile_photo` upload it went up as, or taken off with null.'
        ),
        tags=['auth'],
    )
    @action(detail=False, methods=['get', 'patch'], permission_classes=[IsAuthenticated])
    def me(self, request):
        context = {'request': request}
        if request.method == 'GET':
            return Response(self.user_serializer(request.user, context=context).data)

        serializer = self.user_serializer(
            request.user, data=request.data, partial=True, context=context,
        )
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(serializer.data)

    @extend_schema(
        parameters=[
            OpenApiParameter(
                'project_id', str, OpenApiParameter.QUERY,
                description=(
                    'Optional project id. When set, counts are scoped '
                    'to that project only — the "Shipped on this '
                    'project" receipts on the growth certificate. When '
                    'omitted, counts aggregate across every project '
                    'the caller can reach (the dashboard use case).'
                ),
                required=False,
            ),
        ],
        responses={200: UserStatsSerializer},
        description=(
            'Aggregate counts for the current user. Task/sprint counts '
            'are scoped to work the caller was assigned to. Pass '
            '`project_id` to narrow to a single project.'
        ),
        tags=['auth'],
    )
    @action(
        detail=False,
        methods=['get'],
        permission_classes=[IsAuthenticated],
        url_path='me/stats',
    )
    def me_stats(self, request):
        project = self._resolve_scope_project(request)
        stats = UserStatsService().get_stats_for(request.user, project=project)
        return Response(UserStatsSerializer(asdict(stats)).data)

    @extend_schema(
        parameters=[ORGANIZATION_ID_PARAM],
        responses={200: UserSummarySerializer},
        description=(
            'The current user\'s counts, account-wide or for one '
            'workspace.'
        ),
        tags=['auth'],
    )
    @action(
        detail=False,
        methods=['get'],
        permission_classes=[IsAuthenticated],
        url_path='me/summary',
    )
    def me_summary(self, request):
        organization_id = self._resolve_scope_organization_id(request)
        summary = self.summary_service().build_for(
            request.user, organization_id=organization_id,
        )
        return Response(self.summary_serializer(summary).data)

    @staticmethod
    def _resolve_scope_organization_id(request):
        raw = (request.query_params.get('organization_id') or '').strip()
        if not raw:
            return None
        try:
            return uuid.UUID(raw)
        except ValueError as exc:
            raise ValidationError(
                {'organization_id': 'Not a workspace id.'},
            ) from exc

    @staticmethod
    def _resolve_scope_project(request):
        project_id = (request.query_params.get('project_id') or '').strip()
        if not project_id:
            return None
        from apps.projects.access import ProjectAccess

        project = ProjectAccess.projects_for(request.user).filter(
            pk=project_id,
        ).first()
        if project is None:
            raise PermissionDenied('Project not found or not yours.')
        return project
