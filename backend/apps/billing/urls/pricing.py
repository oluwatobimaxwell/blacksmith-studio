from django.urls import path

from apps.billing.views import PublicPricingView
from apps.billing.views.currencies import CurrenciesView

urlpatterns = [
    path('pricing/', PublicPricingView.as_view(), name='billing-pricing'),
    path('currencies/', CurrenciesView.as_view(), name='billing-currencies'),
]
