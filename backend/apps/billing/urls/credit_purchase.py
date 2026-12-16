from django.urls import path

from apps.billing.views import (
    AcademyCreditPurchasesView,
    CreditCheckoutSessionView,
    CreditConfigView,
    UserCreditPurchasesView,
)

urlpatterns = [
    path(
        'credit-checkout-session/',
        CreditCheckoutSessionView.as_view(),
        name='billing-credit-checkout-session',
    ),
    path(
        'credit-config/',
        CreditConfigView.as_view(),
        name='billing-credit-config',
    ),
    path(
        'credit-purchases/',
        UserCreditPurchasesView.as_view(),
        name='billing-user-credit-purchases',
    ),
    path(
        'academy/<uuid:org_id>/credit-purchases/',
        AcademyCreditPurchasesView.as_view(),
        name='billing-academy-credit-purchases',
    ),
]
