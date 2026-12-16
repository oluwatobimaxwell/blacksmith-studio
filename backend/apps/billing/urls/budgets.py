from django.urls import path

from apps.billing.views import AcademyCreditBudgetDetailView, AcademyCreditBudgetsView

urlpatterns = [
    path(
        'academy/<uuid:org_id>/budgets/',
        AcademyCreditBudgetsView.as_view(),
        name='billing-academy-budgets',
    ),
    path(
        'academy/<uuid:org_id>/budgets/<uuid:budget_id>/',
        AcademyCreditBudgetDetailView.as_view(),
        name='billing-academy-budget-detail',
    ),
]
