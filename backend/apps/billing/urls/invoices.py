from django.urls import path

from apps.billing.views import (
    AcademyInvoiceDetailView,
    AcademyInvoicesView,
    UserInvoiceDetailView,
    UserInvoicesView,
)

urlpatterns = [
    path('invoices/', UserInvoicesView.as_view(), name='billing-user-invoices'),
    path(
        'invoices/<uuid:pk>/',
        UserInvoiceDetailView.as_view(),
        name='billing-user-invoice-detail',
    ),
    path(
        'academy/<uuid:org_id>/invoices/',
        AcademyInvoicesView.as_view(),
        name='billing-academy-invoices',
    ),
    path(
        'academy/<uuid:org_id>/invoices/<uuid:pk>/',
        AcademyInvoiceDetailView.as_view(),
        name='billing-academy-invoice-detail',
    ),
]
