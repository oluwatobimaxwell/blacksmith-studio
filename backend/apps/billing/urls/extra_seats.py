from django.urls import path

from apps.billing.views import ExtraSeatsPreviewView, ExtraSeatsView, ExtraTrialsCheckoutView

urlpatterns = [
    path('extra-seats/', ExtraSeatsView.as_view(), name='billing-extra-seats'),
    path('extra-seats/preview/', ExtraSeatsPreviewView.as_view(), name='billing-extra-seats-preview'),
    path('extra-trials/checkout/', ExtraTrialsCheckoutView.as_view(), name='billing-extra-trials-checkout'),
]
