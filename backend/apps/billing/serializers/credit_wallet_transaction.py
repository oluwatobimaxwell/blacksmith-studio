from rest_framework import serializers

from apps.billing.models import CreditWalletTransaction


class CreditWalletTransactionSerializer(serializers.ModelSerializer):
    """A wallet statement line: the balance before and after a single
    mutation, its signed `delta`, source `kind`, and optional reason.
    `balance_before` is the opening balance of the deduction."""

    class Meta:
        model = CreditWalletTransaction
        fields = [
            'id',
            'kind',
            'delta',
            'balance_before',
            'balance_after',
            'reason',
            'created_at',
        ]
        read_only_fields = fields
