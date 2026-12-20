"""`AppStarter` — a new Studio app made in a project, its code to be written in Studio: one of the workspace's own, with
no code and no version yet, whose id is fixed once made."""

from __future__ import annotations

from typing import Any

from django.db import IntegrityError, transaction

from apps.studio_apps.builds.app_id_suggester import AppIdSuggester
from apps.studio_apps.exceptions import AppRefused
from apps.studio_apps.manifests.manifest_reader import ManifestReader
from apps.studio_apps.models import App
from apps.studio_apps.sources.app_source_access import AppSourceAccess

__all__ = ['AppStarter']

TAKEN = 'An app already has that id. Choose another.'


class AppStarter:
    @staticmethod
    def start(user: Any, project: Any, *, name: str, key: str) -> App:
        """The app, made in `project` by one of its workspace's owners or admins; refused for a name or id it can't
        have."""
        organization = project.organization
        if not AppSourceAccess.may_change(user, organization):
            raise AppRefused('Only owners and admins can make an app.')
        name, key = name.strip(), key.strip()
        if not name or len(name) > ManifestReader.NAME_LONGEST:
            raise AppRefused(f'Give the app a name of up to {ManifestReader.NAME_LONGEST} characters.')
        ManifestReader.check_id(key)
        if AppIdSuggester.taken([key]):
            raise AppRefused(TAKEN)
        try:
            # Two people can claim one id at once: the second is told it is taken, as if it had been all along.
            with transaction.atomic():
                return App.objects.create(key=key, name=name, publisher=organization, made_in=project)
        except IntegrityError as clash:
            if not AppIdSuggester.taken([key]):
                raise
            raise AppRefused(TAKEN) from clash
