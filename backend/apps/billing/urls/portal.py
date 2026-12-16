from django.urls import path

from apps.billing.views import AcademyBillingEmailView, PortalSessionView

urlpatterns = [
    path(
        'portal-session/',
        PortalSessionView.as_view(),
        name='billing-portal-session',
    ),
    path(
        'academy/<uuid:org_id>/billing-email/',
        AcademyBillingEmailView.as_view(),
        name='billing-academy-billing-email',
    ),
]
