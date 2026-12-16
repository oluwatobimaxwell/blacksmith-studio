"""`GET /api/billing/currencies/` — the currency registry, for displays.

Public and per deployment, like the pricing page: which currencies an
amount can be shown in, how each is written, and its rate from the
catalog's dollars. The frontend converts and formats from this rather
than keeping symbols or rates of its own.
"""

from __future__ import annotations

from drf_spectacular.utils import extend_schema
from rest_framework.permissions import AllowAny
from rest_framework.request import Request
from rest_framework.response import Response
from rest_framework.views import APIView

from utils.money import Currencies

from apps.billing.serializers.currencies_response import CurrenciesResponseSerializer


class CurrenciesView(APIView):
    permission_classes = [AllowAny]
    authentication_classes: list = []

    @extend_schema(operation_id='billing_currencies', responses={200: CurrenciesResponseSerializer})
    def get(self, request: Request) -> Response:
        return Response(CurrenciesResponseSerializer({
            'catalog': Currencies.catalog().code,
            'currencies': Currencies.all(),
        }).data)
