from rest_framework import serializers

from apps.organizations.enums import OrganizationKind


class PreviewSizeSpecSerializer(serializers.Serializer):
    """What a plan's live previews get."""

    slug = serializers.CharField()
    name = serializers.CharField()
    cpus = serializers.FloatField()
    memory_mb = serializers.IntegerField()
    database_mb = serializers.IntegerField()
    redis_mb = serializers.IntegerField()
    idle_minutes = serializers.IntegerField()
    #: What it runs on, as people read it: "1 vCPU, 1 GB".
    summary = serializers.CharField()
    #: What a preview runs: "PostgreSQL, a backend server, a frontend
    #: server and Redis".
    runs = serializers.CharField()


class PlanDefinitionSerializer(serializers.Serializer):
    """A plan as `plan_payload` builds it. Every plan includes every
    feature; these are the numbers that tell plans apart."""

    slug = serializers.CharField()
    name = serializers.CharField()
    workspace_kind = serializers.ChoiceField(choices=OrganizationKind.choices)

    # USD is canonical — FE renders these as the headline price.
    price_usd_cents = serializers.IntegerField()
    annual_price_usd_cents = serializers.IntegerField()

    monthly_credits = serializers.IntegerField()
    topup_discount_percent = serializers.IntegerField(min_value=0, max_value=100)
    # Per-credit topup uses USD micros (USD × 1M) because credits cost
    # sub-cent fractions; this is the plan's rate, its discount applied.
    topup_credit_price_usd_micros = serializers.IntegerField()
    topup_min_purchase_usd_cents = serializers.IntegerField()

    trial_days = serializers.IntegerField()
    preview_size = PreviewSizeSpecSerializer(allow_null=True)
    #: Previews up at once across the workspace; null is unlimited.
    max_live_previews = serializers.IntegerField(allow_null=True)
    #: Learners, developers, or trials a month, by the workspace kind;
    #: null for a plan with no seats.
    included_seats = serializers.IntegerField(allow_null=True)
    #: Credits a month an extra seat brings, and what it costs (0 when
    #: the plan sells none). Hiring's extra trial is one-off.
    extra_seat_credits = serializers.IntegerField()
    extra_seat_price_usd_cents = serializers.IntegerField()
    annual_extra_seat_price_usd_cents = serializers.IntegerField()
