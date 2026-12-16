from drf_spectacular.utils import extend_schema_field
from rest_framework import serializers

from apps.organizations.enums import OrganizationKind

from apps.billing.enums import SubscriptionStatus
from apps.billing.models import Subscription


class SubscriptionSerializer(serializers.ModelSerializer):
    plan_name = serializers.SerializerMethodField()
    past_due = serializers.SerializerMethodField()
    #: The trial ended without a plan: readable, nothing new until a plan is chosen.
    expired = serializers.SerializerMethodField()
    billing_mode = serializers.SerializerMethodField()
    #: Why nothing new can be made right now, if it can't: `plan_needed`
    #: (never trialed or paid), `trial_ended`, or `past_due` (payment
    #: overdue past its grace). Blank otherwise.
    write_block = serializers.SerializerMethodField()
    #: A vendor holds a subscription to change in place; otherwise choosing
    #: a plan goes through checkout.
    has_provider_subscription = serializers.BooleanField(read_only=True)
    #: The workspace's kind: which plans it may choose from.
    workspace_kind = serializers.ChoiceField(
        source='organization.kind', choices=OrganizationKind.choices, read_only=True,
    )
    #: Seats taken and the seats the workspace has (its plan's and those
    #: bought): learners, developers, or trials this month. Null for a
    #: workspace with no seats.
    seats_taken = serializers.SerializerMethodField()
    seats_included = serializers.SerializerMethodField()
    #: How often the vendor bills it, `month` or `year`; null without a price.
    billing_interval = serializers.SerializerMethodField()
    #: Whether it can end before its paid time runs out.
    cancels_now = serializers.SerializerMethodField()
    #: Whether more seats can be paid for today rather than with the next payment.
    pays_seats_now = serializers.SerializerMethodField()

    #: What its fields read through, for the view to load in one query.
    RELATED = ('organization', 'provider_price__plan_price')

    class Meta:
        model = Subscription
        fields = [
            'id',
            'plan_slug',
            'plan_name',
            'status',
            'current_period_start',
            'current_period_end',
            'cancel_at_period_end',
            'trial_end',
            'past_due',
            'expired',
            'write_block',
            'has_provider_subscription',
            'grandfathered_until',
            'provider',
            'billing_mode',
            'workspace_kind',
            'extra_seats',
            # Of `extra_seats`, those a payment covered; the rest bring
            # their credits from the next payment.
            'paid_extra_seats',
            'billing_interval',
            'cancels_now',
            'pays_seats_now',
            'seats_taken',
            'seats_included',
            # Provider customer / subscription ids are deliberately
            # NOT exposed — they're internal sync state, not for FE.
        ]
        read_only_fields = fields

    def get_cancels_now(self, obj) -> bool:
        return obj.provider_can('CANCELS_NOW')

    def get_pays_seats_now(self, obj) -> bool:
        return obj.provider_can('PAYS_SEATS_NOW')

    def get_billing_interval(self, obj) -> str | None:
        return obj.billing_interval

    def get_plan_name(self, obj) -> str:
        from apps.billing.plans import get_plan
        return get_plan(obj.plan_slug).name

    def get_seats_taken(self, obj) -> int | None:
        usage = self._seat_usage(obj)
        return usage.taken(obj.organization) if usage.included(obj.organization) is not None else None

    def get_seats_included(self, obj) -> int | None:
        return self._seat_usage(obj).included(obj.organization)

    def _seat_usage(self, obj):
        """One per subscription, handed the row so the seat fields don't
        read it again."""
        from apps.billing.services import SeatUsage

        usages = self.__dict__.setdefault('_seat_usages', {})
        if obj.pk not in usages:
            usages[obj.pk] = SeatUsage(subscription=obj)
        return usages[obj.pk]

    def get_expired(self, obj) -> bool:
        from apps.billing.mode import is_usage_mode_for

        return obj.status == SubscriptionStatus.EXPIRED and not is_usage_mode_for(obj.organization)

    @extend_schema_field(serializers.ChoiceField(choices=[('', 'None'), ('plan_needed', 'No plan yet'), ('trial_ended', 'Trial ended'), ('past_due', 'Payment overdue')]))
    def get_write_block(self, obj) -> str:
        from apps.billing.services import BillingSubjectService, WorkspaceStanding

        return WorkspaceStanding(BillingSubjectService().for_organization(obj.organization)).refusal_code

    def get_billing_mode(self, obj) -> str:
        """`plan` or `credit` — how this workspace pays: a kind that pays only
        with credits reads `credit`, the rest the deployment's. Drives whether
        the FE shows subscription/plan UI or a pure credit wallet."""
        from apps.billing.mode import billing_mode_for
        return billing_mode_for(obj.organization)

    def get_past_due(self, obj) -> bool:
        return obj.status == 'past_due'
