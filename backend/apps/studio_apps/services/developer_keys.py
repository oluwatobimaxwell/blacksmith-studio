"""`DeveloperKeys` — the keys the apps CLI holds: made on an approved sign-in, found by the key shown, revoked."""

from __future__ import annotations

from datetime import timedelta
from typing import ClassVar

from django.utils import timezone

from apps.organizations.models import Organization
from apps.studio_apps.models import DeveloperKey
from utils.uuid_text import UuidText

__all__ = ['DeveloperKeys']


class DeveloperKeys:
    #: How often a key's last use is written, at most.
    TOUCH_EVERY: ClassVar[timedelta] = timedelta(minutes=5)

    def issue(self, *, user, organization: Organization, name: str, session=None) -> tuple[DeveloperKey, str]:
        """A new key, and the whole key to show the CLI once; with `session`, made as the chat's, never for a moment
        a key of the person's own."""
        key = DeveloperKey(user=user, organization=organization, name=name, session=session)
        shown = key.new_key()
        key.save()
        return key, shown

    def of(self, shown: str) -> DeveloperKey | None:
        """The key shown, if it is one, of a person still active; its last use noted."""
        key_id, secret = DeveloperKey.split(shown)
        if not UuidText.is_valid(key_id):
            return None
        key = (
            DeveloperKey.objects.select_related('user', 'organization').filter(pk=key_id, user__is_active=True).first()
        )
        if key is None or not key.answers_to(secret):
            return None
        now = timezone.now()
        if key.last_used_at is None or now - key.last_used_at > self.TOUCH_EVERY:
            DeveloperKey.objects.filter(pk=key.pk).update(last_used_at=now)
            key.last_used_at = now
        return key

    def of_user(self, user):
        """The keys the person signed the CLI in with; not those Studio holds for their chats."""
        return DeveloperKey.objects.filter(user=user, session__isnull=True).select_related('organization')
