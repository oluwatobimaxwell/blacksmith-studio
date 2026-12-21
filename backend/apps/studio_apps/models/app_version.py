"""`AppVersion` — one uploaded version of an outside app: its manifest and the files it serves."""

from __future__ import annotations

from functools import cached_property

from django.conf import settings
from django.db import models

from utils.models import BaseModel

from apps.studio_apps.manifests.manifest import Manifest
from apps.studio_apps.models.enums.installation_status import InstallationStatus
from apps.studio_apps.models.enums.review_status import ReviewStatus

__all__ = ['AppVersion']


class AppVersion(BaseModel):
    """Never changed once uploaded: what was checked is what is served."""

    app = models.ForeignKey('studio_apps.App', on_delete=models.CASCADE, related_name='versions')
    version = models.CharField(max_length=40)
    manifest = models.JSONField()
    #: Every file of the bundle, by its path in it, with its SHA-256.
    files = models.JSONField(default=dict)
    #: The skills it teaches the agent, each's Markdown by its name.
    skills = models.JSONField(default=dict)
    #: Where the bundle as uploaded is kept.
    bundle_key = models.CharField(max_length=512)
    #: The bundle's files together, in bytes.
    size = models.BigIntegerField(default=0)
    #: Its server refuses calls Studio did not sign: false for one built before signing, or with no server.
    checks_calls = models.BooleanField(default=False)
    review_status = models.CharField(max_length=16, choices=ReviewStatus.choices, default=ReviewStatus.NOT_REVIEWED)
    uploaded_by = models.ForeignKey(settings.AUTH_USER_MODEL, null=True, on_delete=models.SET_NULL, related_name='+')
    #: The saved source it was published from, for an app built in Studio: kept for as long as the version is.
    source = models.ForeignKey(
        'studio_apps.AppSource', null=True, blank=True, on_delete=models.PROTECT, related_name='versions'
    )

    class Meta:
        ordering = ['-created_at']
        constraints = [models.UniqueConstraint(fields=['app', 'version'], name='one_upload_per_app_version')]

    def __str__(self) -> str:
        return f'{self.app_id} {self.version}'

    @classmethod
    def served(cls, origin_label: str, version: str) -> AppVersion | None:
        """The version whose screens an app's origin serves at `/<version>/`: only one some workspace runs."""
        return (
            cls.objects.select_related('app')
            .filter(app__origin_label=origin_label, version=version, installations__status=InstallationStatus.ACTIVE)
            .first()
        )

    @property
    def is_behind_on_security(self) -> bool:
        """An uploaded server that takes calls Studio did not sign: uploading it again, built with today's SDK,
        brings it up to date. Never a dev install's, which only its own machine reaches."""
        return self.declared.server is not None and not self.checks_calls and not self.app.is_in_development

    @cached_property
    def declared(self) -> Manifest:
        """Its manifest, read."""
        return Manifest.of(self.manifest)

    def stored_key(self, path: str) -> str:
        """Where one of its files is kept."""
        return self.key_for(self.app.origin_label, self.version, path)

    @staticmethod
    def key_for(origin_label: str, version: str, path: str) -> str:
        """Where a file of an app's version is kept, known before the version is saved."""
        return f'apps/{origin_label}/{version}/{path}'
