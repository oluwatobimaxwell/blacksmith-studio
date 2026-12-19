"""Mounted under `/api/apps/developer/`: the apps CLI's sign-in and keys."""

from django.urls import path

from apps.studio_apps.views.developer import (
    DeveloperKeyDetailView,
    DeveloperKeyListView,
    DeveloperMeView,
    DeveloperSignInApproveView,
    DeveloperSignInBeginView,
    DeveloperSignInCollectView,
    DeveloperSignInDenyView,
    DeveloperSignInDetailView,
)

urlpatterns = [
    path('sign-ins/', DeveloperSignInBeginView.as_view(), name='developer-sign-ins'),
    path('sign-ins/collect/', DeveloperSignInCollectView.as_view(), name='developer-sign-in-collect'),
    path('sign-ins/<str:code>/', DeveloperSignInDetailView.as_view(), name='developer-sign-in'),
    path('sign-ins/<str:code>/approve/', DeveloperSignInApproveView.as_view(), name='developer-sign-in-approve'),
    path('sign-ins/<str:code>/deny/', DeveloperSignInDenyView.as_view(), name='developer-sign-in-deny'),
    path('me/', DeveloperMeView.as_view(), name='developer-me'),
    path('keys/', DeveloperKeyListView.as_view(), name='developer-keys'),
    path('keys/<uuid:pk>/', DeveloperKeyDetailView.as_view(), name='developer-key'),
]
