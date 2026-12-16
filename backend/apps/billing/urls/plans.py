from django.urls import path

from apps.billing.views import PlanCatalogView

urlpatterns = [
    path('plans/', PlanCatalogView.as_view(), name='billing-plans'),
]
