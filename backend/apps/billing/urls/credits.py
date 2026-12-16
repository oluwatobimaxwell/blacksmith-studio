from django.urls import path

from apps.billing.views import (
    AcademyCreditAlertView,
    AcademyCreditsView,
    UserCreditAlertView,
    UserCreditsView,
)

urlpatterns = [
    path('credits/', UserCreditsView.as_view(), name='billing-user-credits'),
    path(
        'credits/alert/',
        UserCreditAlertView.as_view(),
        name='billing-user-credit-alert',
    ),
    path(
        'academy/<uuid:org_id>/credits/',
        AcademyCreditsView.as_view(),
        name='billing-academy-credits',
    ),
    path(
        'academy/<uuid:org_id>/credits/alert/',
        AcademyCreditAlertView.as_view(),
        name='billing-academy-credit-alert',
    ),
]
