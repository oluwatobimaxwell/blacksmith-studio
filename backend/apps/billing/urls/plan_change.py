from django.urls import path

from apps.billing.views import PlanChangeView, ProrationPreviewView

urlpatterns = [
    path(
        'proration-preview/',
        ProrationPreviewView.as_view(),
        name='billing-proration-preview',
    ),
    path(
        'plan-change/',
        PlanChangeView.as_view(),
        name='billing-plan-change',
    ),
]
