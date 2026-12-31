"""Mounted under `/api/apps/backend/`: what an app's hosted backend calls with its container's token."""

from django.urls import path

from apps.studio_apps.views.backend import (
    AppBackendBootView,
    AppBackendEmailSendView,
    AppFileConfirmView,
    AppFileDetailView,
    AppFileListView,
    AppStorageEntryView,
    AppStorageListView,
)

urlpatterns = [
    path('boot/', AppBackendBootView.as_view(), name='app-backend-boot'),
    path('email/send/', AppBackendEmailSendView.as_view(), name='app-backend-email-send'),
    path('storage/', AppStorageListView.as_view(), name='app-backend-storage'),
    path('storage/<path:key>', AppStorageEntryView.as_view(), name='app-backend-storage-entry'),
    path('files/', AppFileListView.as_view(), name='app-backend-files'),
    path('files/<uuid:file_id>/', AppFileDetailView.as_view(), name='app-backend-file'),
    path('files/<uuid:file_id>/confirm/', AppFileConfirmView.as_view(), name='app-backend-file-confirm'),
]
