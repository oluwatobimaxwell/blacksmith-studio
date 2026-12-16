from django.urls import path

from apps.billing.views import AcademySubscriptionView, UserSubscriptionView

urlpatterns = [
    path(
        'subscription/',
        UserSubscriptionView.as_view(),
        name='billing-user-subscription',
    ),
    path(
        'academy/<uuid:org_id>/subscription/',
        AcademySubscriptionView.as_view(),
        name='billing-academy-subscription',
    ),
]
