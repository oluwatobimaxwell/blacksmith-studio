"""Provider webhook routes.

Mounted under `/api/webhooks/` by `config/urls.py` so the URL stays
`/api/webhooks/<provider>` — matches the GitHub webhook pattern, no
trailing slash.
"""

from django.urls import path

from apps.billing.views import PaymentProviderWebhookView

urlpatterns = [
    path(
        '<str:provider>',
        PaymentProviderWebhookView.as_view(),
        name='payment-provider-webhook',
    ),
]
