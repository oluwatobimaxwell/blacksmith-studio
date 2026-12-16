"""What a new number of extra seats would charge today and after, before
the buyer confirms."""

from __future__ import annotations

from drf_spectacular.utils import extend_schema
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.billing.exceptions import ExtraSeatsRefused
from apps.billing.serializers import ProrationPreviewResponseSerializer
from apps.billing.serializers.extra_seats import ExtraSeatsRequestSerializer
from apps.billing.services import ExtraSeats
from apps.billing.views.checkout import _resolve_subject_with_role_check


class ExtraSeatsPreviewView(APIView):
    permission_classes = [IsAuthenticated]

    @extend_schema(request=ExtraSeatsRequestSerializer, responses={200: ProrationPreviewResponseSerializer})
    def post(self, request):
        body = ExtraSeatsRequestSerializer(data=request.data)
        body.is_valid(raise_exception=True)
        subject = _resolve_subject_with_role_check(
            request, subject_kind=body.validated_data['subject_kind'], subject_id=body.validated_data['subject_id'],
        )
        try:
            preview = ExtraSeats().preview(subject.organization, body.validated_data['quantity'])
        except ExtraSeatsRefused as exc:
            return Response({'detail': str(exc)}, status=400)
        return Response(ProrationPreviewResponseSerializer(preview).data)
