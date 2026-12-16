from django.urls import path

from apps.billing.views import AcademyAiBalanceView

urlpatterns = [
    path('academy/<uuid:org_id>/ai-balance/', AcademyAiBalanceView.as_view(), name='billing-academy-ai-balance'),
]
