from django.contrib import admin

from apps.billing.models import (
    CreditPurchase,
    CreditWallet,
    Invoice,
    InvoiceLineItem,
    PaymentProviderEvent,
    Subscription,
    UsageCounter,
)


@admin.register(Subscription)
class SubscriptionAdmin(admin.ModelAdmin):
    list_display = (
        'subject_label', 'plan_slug', 'status',
        'cancel_at_period_end', 'trial_end',
        'provider', 'created_at',
    )
    list_filter = ('plan_slug', 'status', 'provider')
    search_fields = (
        'organization__name', 'organization__slug',
        'provider_customer_id', 'provider_subscription_id',
    )
    ordering = ('-created_at',)
    readonly_fields = ('id', 'created_at', 'updated_at')

    @admin.display(description='Subject')
    def subject_label(self, obj) -> str:
        return obj.organization.slug


@admin.register(CreditWallet)
class CreditWalletAdmin(admin.ModelAdmin):
    list_display = ('subject_label', 'purchased_balance', 'updated_at')
    search_fields = ('organization__name', 'organization__slug')
    ordering = ('-updated_at',)
    readonly_fields = ('id', 'created_at', 'updated_at')

    @admin.display(description='Subject')
    def subject_label(self, obj) -> str:
        return obj.organization.slug


@admin.register(UsageCounter)
class UsageCounterAdmin(admin.ModelAdmin):
    list_display = (
        'subject_label', 'metric', 'period_kind',
        'period_start', 'count', 'scope_id',
    )
    list_filter = ('metric', 'period_kind')
    search_fields = ('organization__name', 'organization__slug')
    ordering = ('-period_start',)
    readonly_fields = ('id', 'created_at', 'updated_at')

    @admin.display(description='Subject')
    def subject_label(self, obj) -> str:
        return obj.organization.slug


@admin.register(CreditPurchase)
class CreditPurchaseAdmin(admin.ModelAdmin):
    list_display = (
        'subject_label', 'credits_added', 'amount_paid_cents',
        'provider', 'status', 'created_at',
    )
    list_filter = ('provider', 'status')
    search_fields = (
        'organization__name', 'organization__slug',
        'provider_checkout_session_id', 'provider_payment_intent_id',
    )
    ordering = ('-created_at',)
    readonly_fields = (
        'id', 'created_at', 'updated_at',
        'provider_checkout_session_id', 'provider_payment_intent_id',
    )

    @admin.display(description='Subject')
    def subject_label(self, obj) -> str:
        return obj.organization.slug


class InvoiceLineItemInline(admin.TabularInline):
    model = InvoiceLineItem
    extra = 0
    readonly_fields = ('id', 'provider_line_item_id', 'created_at')


@admin.register(Invoice)
class InvoiceAdmin(admin.ModelAdmin):
    list_display = (
        'subject_label', 'number', 'status',
        'amount_due_cents', 'amount_paid_cents', 'currency',
        'provider', 'created_at',
    )
    list_filter = ('status', 'provider', 'currency')
    search_fields = (
        'number', 'organization__name', 'organization__slug',
        'provider_invoice_id',
    )
    ordering = ('-created_at',)
    readonly_fields = (
        'id', 'created_at', 'updated_at',
        'hosted_invoice_url', 'pdf_url', 'provider_invoice_id',
    )
    inlines = [InvoiceLineItemInline]

    @admin.display(description='Subject')
    def subject_label(self, obj) -> str:
        return obj.organization.slug


@admin.register(PaymentProviderEvent)
class PaymentProviderEventAdmin(admin.ModelAdmin):
    list_display = (
        'provider', 'event_type', 'external_event_id',
        'status', 'received_at', 'processed_at',
    )
    list_filter = ('provider', 'status', 'event_type')
    search_fields = ('external_event_id', 'event_type')
    ordering = ('-received_at',)
    readonly_fields = (
        'id', 'received_at', 'processed_at',
        'payload', 'created_at', 'updated_at',
    )
