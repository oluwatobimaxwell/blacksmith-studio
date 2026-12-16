"""The Members page's read: a page of members with what each is working on, for whoever may manage members
(`can_manage_members`)."""

from __future__ import annotations

from datetime import timedelta

from django.utils import timezone
from drf_spectacular.utils import OpenApiParameter, extend_schema
from rest_framework.generics import ListAPIView
from rest_framework.permissions import IsAuthenticated

from apps.organizations.filters import MemberSearchFilter
from apps.organizations.permissions import CanManageMembersPermission
from apps.organizations.serializers import MemberWorkRowSerializer
from apps.organizations.services import MemberActivityService, MemberProjectsService, MemberWorkRows
from apps.organizations.views.member_activity import STATE_PARAM, days_from

WEEK_PARAM = OpenApiParameter(
    'days', int, OpenApiParameter.QUERY, required=False,
    description='How far back tasks done and pull requests merged reach. Defaults to 7.',
)


class MemberWorkListView(ListAPIView):
    """A page of the roster, worst first, each member with the projects they are on, the task they are on now, and
    what they finished and merged over the window."""

    permission_classes = [IsAuthenticated, CanManageMembersPermission]
    organization_url_kwarg = 'org_id'
    serializer_class = MemberWorkRowSerializer
    filterset_class = MemberSearchFilter

    @extend_schema(parameters=[STATE_PARAM, WEEK_PARAM])
    def get(self, request, *args, **kwargs):
        return super().get(request, *args, **kwargs)

    def get_queryset(self):
        from apps.organizations.models import Enrollment

        if getattr(self, 'swagger_fake_view', False):
            return Enrollment.objects.none()
        return MemberActivityService().roster(
            org_id=self.kwargs['org_id'], state=self.request.query_params.get('state', 'all'), with_spend=False,
        )

    def paginate_queryset(self, queryset):
        page = super().paginate_queryset(queryset)
        if page is not None:
            since = timezone.now() - timedelta(days=days_from(self.request))
            MemberProjectsService().attach(org_id=self.kwargs['org_id'], rows=page)
            MemberWorkRows().attach(org_id=self.kwargs['org_id'], rows=page, since=since)
        return page
