from django.urls import path

from apps.billing.views import (
    AcademyCreditTransactionsView,
    UserCreditTransactionsView,
)

urlpatterns = [
    path(
        'credit-transactions/',
        UserCreditTransactionsView.as_view(),
        name='billing-user-credit-transactions',
    ),
    path(
        'academy/<uuid:org_id>/credit-transactions/',
        AcademyCreditTransactionsView.as_view(),
        name='billing-academy-credit-transactions',
    ),
]
