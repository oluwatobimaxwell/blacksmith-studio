from django.urls import path

from apps.billing.views import AcademyUsageHistoryView, AcademyUsageView, UserUsageView

urlpatterns = [
    path('usage/', UserUsageView.as_view(), name='billing-user-usage'),
    path(
        'academy/<uuid:org_id>/usage/',
        AcademyUsageView.as_view(),
        name='billing-academy-usage',
    ),
    path(
        'academy/<uuid:org_id>/usage-history/',
        AcademyUsageHistoryView.as_view(),
        name='billing-academy-usage-history',
    ),
]
