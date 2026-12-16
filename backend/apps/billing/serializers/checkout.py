from rest_framework import serializers

from apps.billing.providers import subscription_providers
from apps.billing.serializers.offered_provider_field import OfferedProviderField


class CheckoutSessionRequestSerializer(serializers.Serializer):
    SUBJECT_KIND_CHOICES = (('user', 'user'), ('organization', 'organization'))
    INTERVAL_CHOICES = (('monthly', 'monthly'), ('annual', 'annual'))

    subject_kind = serializers.ChoiceField(choices=SUBJECT_KIND_CHOICES, default='user')
    subject_id = serializers.UUIDField(required=False, allow_null=True)
    plan_slug = serializers.CharField()
    interval = serializers.ChoiceField(choices=INTERVAL_CHOICES, default='monthly')
    #: Seats beyond the plan's, or trials for a hiring workspace.
    extra_seats = serializers.IntegerField(min_value=0, default=0)
    success_path = serializers.CharField()
    cancel_path = serializers.CharField()
    #: Who takes the money: one of the pricing payload's `providers`.
    provider = OfferedProviderField(offered=subscription_providers)

    def validate_plan_slug(self, value: str) -> str:
        from apps.billing.plans import PlanCatalog
        if not PlanCatalog.exists(value):
            raise serializers.ValidationError(f'Unknown plan {value!r}.')
        return value

    def validate(self, attrs):
        if attrs['subject_kind'] == 'organization' and not attrs.get('subject_id'):
            raise serializers.ValidationError({
                'subject_id': 'Required when subject_kind="organization".',
            })
        return attrs


class CheckoutSessionResponseSerializer(serializers.Serializer):
    url = serializers.URLField()


class CancelSubscriptionRequestSerializer(serializers.Serializer):
    SUBJECT_KIND_CHOICES = (('user', 'user'), ('organization', 'organization'))

    subject_kind = serializers.ChoiceField(choices=SUBJECT_KIND_CHOICES, default='user')
    subject_id = serializers.UUIDField(required=False, allow_null=True)
    at_period_end = serializers.BooleanField(default=True)

    def validate(self, attrs):
        if attrs['subject_kind'] == 'organization' and not attrs.get('subject_id'):
            raise serializers.ValidationError({
                'subject_id': 'Required when subject_kind="organization".',
            })
        return attrs
