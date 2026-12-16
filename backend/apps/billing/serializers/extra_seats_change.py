from __future__ import annotations

from rest_framework import serializers

from apps.billing.enums import PayWhen
from apps.billing.serializers.extra_seats import ExtraSeatsRequestSerializer

__all__ = ['ExtraSeatsChangeRequestSerializer']


class ExtraSeatsChangeRequestSerializer(ExtraSeatsRequestSerializer):
    #: When more seats are paid for. Fewer are never charged.
    pay_when = serializers.ChoiceField(choices=PayWhen.choices, default=PayWhen.NEXT_PAYMENT)
