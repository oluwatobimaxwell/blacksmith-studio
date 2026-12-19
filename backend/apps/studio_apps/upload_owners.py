"""What studio_apps takes uploads for: an app's bundle, uploaded by someone who can manage the workspace's apps, and
an app's source, saved by someone who may change it."""

from __future__ import annotations

from typing import Any

from django.core.exceptions import ValidationError

from apps.organizations.models import Organization
from apps.studio_apps.models import App
from apps.studio_apps.sources.app_source_access import AppSourceAccess
from apps.uploads.enums import UploadPurpose
from apps.uploads.exceptions import UploadRefused
from apps.uploads.owners import owners
from utils.capabilities.orchestrator import Capabilities

__all__ = ['register']


def _app_manager(user: Any, owner_id: str) -> str:
    try:
        organization = Organization.objects.filter(pk=owner_id).first()
    except (ValueError, ValidationError):
        organization = None
    if organization is None or not Capabilities.for_user(user).allows('can_manage_apps', organization=organization):
        raise UploadRefused('Only owners and admins can upload apps.')
    return f'workspace-{organization.pk}'


def _source_editor(user: Any, owner_id: str) -> str:
    try:
        app = App.objects.select_related('publisher').filter(pk=owner_id).first()
    except (ValueError, ValidationError):
        app = None
    refusal = AppSourceAccess.refusal(user, app)
    if refusal:
        raise UploadRefused(refusal)
    return f'app-{app.pk}'


def register() -> None:
    owners.register(UploadPurpose.APP_BUNDLE, _app_manager)
    owners.register(UploadPurpose.APP_SOURCE, _source_editor)
