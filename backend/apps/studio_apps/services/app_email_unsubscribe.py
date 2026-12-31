"""`AppEmailUnsubscribe` — the link in every app email that stops a workspace's apps emailing that address."""

from __future__ import annotations

from typing import ClassVar

from django.core import signing
from django.urls import reverse

from apps.studio_apps.models import AppEmailSuppression
from utils.brand import BrandAssets

__all__ = ['AppEmailUnsubscribe']


class AppEmailUnsubscribe:
    """The link carries the workspace and the address, signed so nobody can unsubscribe someone else. It does not
    expire: an old email's link still works."""

    SALT: ClassVar[str] = 'studio_apps.app_email.unsubscribe'

    def url(self, organization_id: object, address: str) -> str:
        token = signing.dumps({'o': str(organization_id), 'a': address}, salt=self.SALT, compress=True)
        return f"{BrandAssets().site_origin()}{reverse('app-email-unsubscribe', kwargs={'token': token})}"

    def read(self, token: str) -> tuple[str, str] | None:
        """The workspace and address a link names; none for a link that was not ours."""
        try:
            signed = signing.loads(token, salt=self.SALT)
        except signing.BadSignature:
            return None
        return signed['o'], signed['a']

    @staticmethod
    def unsubscribed(organization_id: object, addresses: list[str]) -> set[str]:
        """Those of these that asked the workspace for no more app email."""
        return set(
            AppEmailSuppression.objects.filter(organization_id=organization_id, address__in=addresses).values_list(
                'address', flat=True
            )
        )

    def unsubscribe(self, organization_id: str, address: str) -> None:
        AppEmailSuppression.objects.get_or_create(organization_id=organization_id, address=address)
