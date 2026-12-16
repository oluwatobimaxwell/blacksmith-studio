from drf_spectacular.utils import extend_schema_field
from rest_framework import serializers

from utils.money import Currencies

__all__ = ['CheckoutProviderSerializer']


class CheckoutProviderSerializer(serializers.Serializer):
    """One way to pay: who the vendor is and the money it takes.

    Everything the buyer's screen needs to name an option comes from
    here, so adding a provider is a file in `providers/` and nothing
    else. A client holding any part of it (a table of vendor names, a
    currency-to-word map) is a second place to edit and a way for the
    two to disagree about what is on offer.
    """

    slug = serializers.CharField()
    name = serializers.CharField()
    blurb = serializers.CharField()
    charge_currency = serializers.CharField()
    #: The currency's word in a sentence ("naira"), from the registry.
    charge_currency_label = serializers.SerializerMethodField()

    @extend_schema_field(serializers.CharField())
    def get_charge_currency_label(self, provider) -> str:
        return Currencies.get(provider.charge_currency).label
