from rest_framework import serializers


class _BasePlanChangeRequest(serializers.Serializer):
    SUBJECT_KIND_CHOICES = (('user', 'user'), ('organization', 'organization'))
    INTERVAL_CHOICES = (('monthly', 'monthly'), ('annual', 'annual'))

    subject_kind = serializers.ChoiceField(choices=SUBJECT_KIND_CHOICES, default='user')
    subject_id = serializers.UUIDField(required=False, allow_null=True)
    plan_slug = serializers.CharField()
    interval = serializers.ChoiceField(choices=INTERVAL_CHOICES, default='monthly')
    #: Seats beyond the new plan's, or trials for a hiring workspace.
    #: Left out, the subscription keeps the seats it has.
    extra_seats = serializers.IntegerField(min_value=0, required=False, allow_null=True, default=None)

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


class ProrationPreviewRequestSerializer(_BasePlanChangeRequest):
    pass


class PlanChangeRequestSerializer(_BasePlanChangeRequest):
    #: Where paying for trials bought with the plan comes back to.
    success_path = serializers.CharField(required=False, allow_blank=True, default='')
    cancel_path = serializers.CharField(required=False, allow_blank=True, default='')


class ProrationLineItemSerializer(serializers.Serializer):
    description = serializers.CharField()
    amount_cents = serializers.IntegerField()


class ProrationPreviewResponseSerializer(serializers.Serializer):
    prorated_amount_cents = serializers.IntegerField()
    currency = serializers.CharField()
    next_invoice_date = serializers.DateTimeField(allow_null=True)
    line_items = ProrationLineItemSerializer(many=True)
    #: The payment on `next_invoice_date`, at the new price.
    next_amount_cents = serializers.IntegerField()
