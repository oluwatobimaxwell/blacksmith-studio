"""Guided-tour progress: what this person has seen, and where they got to.

Three routes and no knowledge of any particular tour. `tour_key` is
whatever the client declared its steps under, so a tour added to a
bundle needs nothing here — which is the point of putting the steps in
the client and only the bookmark on the server.
"""

from __future__ import annotations

from drf_spectacular.utils import extend_schema
from rest_framework import status, viewsets
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response

from apps.users.serializers import (
    TourProgressWriteSerializer,
    UserTourProgressSerializer,
)
from apps.users.services import TourProgressService


@extend_schema(tags=['tours'])
class TourProgressViewSet(viewsets.GenericViewSet):
    serializer_class = UserTourProgressSerializer
    permission_classes = [IsAuthenticated]
    #: Not paginated, unlike every other list here. This is a handful
    #: of rows per person, read once on boot to decide what to start;
    #: a page envelope around two rows would make every client unwrap
    #: it for nothing.
    pagination_class = None
    lookup_field = 'tour_key'
    #: Keys are slugs — `first-day`, `first-task`. Spelled out because
    #: the default lookup regex stops at a hyphen.
    lookup_value_regex = '[-a-zA-Z0-9_]+'

    @extend_schema(responses={200: UserTourProgressSerializer(many=True)})
    def list(self, request):
        """Every tour this person has touched, in one request.

        The client asks once on boot and decides what to start from
        the answer, rather than a request per tour before each one.
        """
        rows = TourProgressService().for_user(request.user)
        return Response(UserTourProgressSerializer(rows, many=True).data)

    @extend_schema(
        request=TourProgressWriteSerializer,
        responses={200: UserTourProgressSerializer},
    )
    def update(self, request, tour_key=None):
        """Write where they are. Creates the row on the first step."""
        body = TourProgressWriteSerializer(data=request.data)
        body.is_valid(raise_exception=True)
        row = TourProgressService().record(
            user=request.user,
            tour_key=tour_key or '',
            step_index=body.validated_data['step_index'],
            ending=body.validated_data['ending'],
        )
        return Response(UserTourProgressSerializer(row).data)

    @extend_schema(request=None, responses={204: None})
    def destroy(self, request, tour_key=None):
        """Forget it, so the tour runs again from the top — what
        "Take the tour" does for somebody who skipped it."""
        TourProgressService().reset(user=request.user, tour_key=tour_key or '')
        return Response(status=status.HTTP_204_NO_CONTENT)
