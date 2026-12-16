from django.urls import path

from apps.billing.views import CancelSubscriptionView, CheckoutSessionView

urlpatterns = [
    path(
        'checkout-session/',
        CheckoutSessionView.as_view(),
        name='billing-checkout-session',
    ),
    path(
        'subscription/cancel/',
        CancelSubscriptionView.as_view(),
        name='billing-subscription-cancel',
    ),
]
