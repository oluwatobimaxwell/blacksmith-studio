from drf_spectacular.utils import extend_schema_field
from rest_framework import serializers

from utils.money import Currencies

from apps.billing.models import CreditPurchase
from apps.billing.providers import UnknownProvider, available_providers, provider_class
from apps.billing.serializers.checkout_provider import CheckoutProviderSerializer
from apps.billing.serializers.offered_provider_field import OfferedProviderField


class CreditCheckoutSessionRequestSerializer(serializers.Serializer):
    SUBJECT_KIND_CHOICES = (('user', 'user'), ('organization', 'organization'))

    subject_kind = serializers.ChoiceField(choices=SUBJECT_KIND_CHOICES, default='user')
    subject_id = serializers.UUIDField(required=False, allow_null=True)
    # Unbounded here on purpose. The floor belongs to the provider
    # taking the money, `CheckoutService` holds it, and the view
    # already turns that refusal into the same 400 under the same key
    # — so a minimum written here would be a second copy of one rule,
    # and a field-level one could not name the provider it came from.
    credits = serializers.IntegerField()
    success_path = serializers.CharField()
    cancel_path = serializers.CharField()
    provider = OfferedProviderField(offered=available_providers)

    def validate(self, attrs):
        if attrs['subject_kind'] == 'organization' and not attrs.get('subject_id'):
            raise serializers.ValidationError({
                'subject_id': 'Required when subject_kind="organization".',
            })
        return attrs


class CreditCheckoutSessionResponseSerializer(serializers.Serializer):
    url = serializers.URLField()
    amount_cents = serializers.IntegerField()


class CreditProviderSerializer(CheckoutProviderSerializer):
    """A way to pay for credits: the provider, and its own floor. The
    amount is named before the provider is chosen, so each one has to
    say what it will refuse rather than the buyer discovering it in a
    400 after committing."""

    min_credits = serializers.IntegerField()


class CreditConfigSerializer(serializers.Serializer):
    """Public credit-purchase bounds. The FE reads this once to render
    the freeform input — never hardcode these values on the client.

    `price_per_credit_micros` is the sub-cent topup rate (USD × 1M)
    the buyer pays: the standard rate, less `discount_percent` when the
    request names the workspace buying. The FE computes the total
    dollar amount from credits × this rate.

    `providers` is every way to pay this deployment can actually
    offer, each with the currency it debits the card in. Both facts
    are the server's: which providers hold credentials is environment,
    and the price is quoted in USD whoever takes it — so a client left
    to guess shows a dollar figure to someone about to be charged in
    naira. The *order* they are offered in is not here, because that
    depends on where the buyer is and the browser owns that.
    """
    price_per_credit_micros = serializers.IntegerField()
    #: The rate before the plan's discount, to show what it saves.
    standard_price_per_credit_micros = serializers.IntegerField()
    #: Taken off the standard rate by the buying workspace's plan.
    discount_percent = serializers.IntegerField(min_value=0, max_value=100)
    #: The plan giving that discount; empty without one.
    discount_plan_name = serializers.CharField(allow_blank=True)
    # The lowest floor on offer, so the picker can go as low as the
    # cheapest way to pay allows. Each provider's own floor is on its
    # entry in `providers`, and there is no product-wide default to
    # fall back on — the number belongs to whoever takes the money.
    min_credits = serializers.IntegerField()
    providers = CreditProviderSerializer(many=True)


class CreditPurchaseSerializer(serializers.ModelSerializer):
    """One purchase, as a receipt rather than a line.

    The list used to answer with what a row needs — how many credits,
    how much, when — and a reader who wanted to know anything else
    about a payment they had made had nowhere to go. The three fields
    added here are the ones a receipt is asked for: whose wallet the
    credits went to, who took the money, what they debited the card
    in, and the reference to quote when asking either of us about it.

    `charge_currency_label` is the server's to say. The amount is held
    in USD cents whoever took the payment, so a naira provider's row
    reads "$50" for a card debited in naira, and a client left to
    infer that from a slug would need its own table of who charges in
    what — the same table `CreditProviderSerializer` exists to stop
    it keeping.
    """

    # Which workspace the credits went to. A buyer with a personal
    # workspace and a team one has two wallets and two sets of
    # receipts, and a receipt that does not say which is a receipt
    # they have to guess about.
    organization_name = serializers.CharField(
        source='organization.name', read_only=True,
    )
    provider_label = serializers.SerializerMethodField()
    charge_currency_label = serializers.SerializerMethodField()
    # The vendor's own id for the payment. `provider_payment_intent_id`
    # is our column name for what a buyer knows as the reference on
    # their statement, and it is a manual sale's external reference
    # too, so the public name says what it is for.
    payment_reference = serializers.CharField(
        source='provider_payment_intent_id', read_only=True,
    )

    class Meta:
        model = CreditPurchase
        fields = [
            'id', 'organization_name', 'credits_added', 'amount_paid_cents',
            'provider', 'provider_label', 'charge_currency_label',
            'payment_reference', 'status', 'created_at',
        ]
        read_only_fields = [
            'id', 'credits_added', 'amount_paid_cents',
            'provider', 'status', 'created_at',
        ]

    @extend_schema_field(serializers.CharField())
    def get_provider_label(self, purchase: CreditPurchase) -> str:
        return purchase.get_provider_display()

    @extend_schema_field(serializers.CharField())
    def get_charge_currency_label(self, purchase: CreditPurchase) -> str:
        """What the card was actually debited in, in a word.

        Empty for a manual sale, which is a bank transfer or a cheque
        and has no provider to ask. Read off the class rather than an
        instance: building a provider is not free of consequence, and
        this is a read.
        """
        try:
            return Currencies.get(provider_class(purchase.provider).charge_currency).label
        except UnknownProvider:
            return ''
