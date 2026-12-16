from rest_framework import serializers

from apps.billing.models import Invoice, InvoiceLineItem


class InvoiceLineItemSerializer(serializers.ModelSerializer):
    class Meta:
        model = InvoiceLineItem
        fields = ['id', 'description', 'amount_cents', 'quantity']
        read_only_fields = fields


class InvoiceSerializer(serializers.ModelSerializer):
    """List shape — keep it slim. Detail responses use the *Detail
    serializer below to include line items."""

    class Meta:
        model = Invoice
        fields = [
            'id', 'number', 'status', 'currency',
            'amount_due_cents', 'amount_paid_cents',
            'period_start', 'period_end',
            'hosted_invoice_url', 'pdf_url',
            'provider', 'created_at',
        ]
        read_only_fields = fields


class InvoiceDetailSerializer(InvoiceSerializer):
    line_items = InvoiceLineItemSerializer(many=True, read_only=True)

    class Meta(InvoiceSerializer.Meta):
        fields = [*InvoiceSerializer.Meta.fields, 'line_items']
        read_only_fields = fields
