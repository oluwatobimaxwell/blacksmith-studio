"""Uploads, mounted at `/api/uploads/`."""

from django.urls import path

from apps.uploads.views import UploadGrantView

urlpatterns = [
    path('', UploadGrantView.as_view(), name='upload-grant'),
]
