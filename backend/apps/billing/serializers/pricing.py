"""Public `/api/billing/pricing/` response shape — see views/pricing.py."""

from rest_framework import serializers

from apps.billing.serializers.checkout_provider import CheckoutProviderSerializer
from apps.billing.serializers.plan import PlanDefinitionSerializer


class PricingPlanSerializer(PlanDefinitionSerializer):
    """One plan card on the public pricing page: the plan, and the
    marketing copy beside it."""

    tagline = serializers.CharField(allow_blank=True)
    highlight = serializers.BooleanField()


class PricingCompareRowSerializer(serializers.Serializer):
    label = serializers.CharField()
    # Keyed by plan slug. Values are pre-rendered strings ("7,500",
    # "10% off", "No limit") so the frontend renders them as they are.
    values = serializers.DictField(child=serializers.CharField())


class PricingCompareSectionSerializer(serializers.Serializer):
    #: Stable: `seats`, `credits`, `previews`.
    key = serializers.CharField()
    title = serializers.CharField()
    rows = PricingCompareRowSerializer(many=True)


class PricingResponseSerializer(serializers.Serializer):
    """Single payload that powers the entire marketing pricing page."""

    plans = PricingPlanSerializer(many=True)
    compare_sections = PricingCompareSectionSerializer(many=True)
    #: Who can take a plan, in registration order; the reader's own
    #: currency first is the client's call, as it is for top-ups.
    providers = CheckoutProviderSerializer(many=True)
