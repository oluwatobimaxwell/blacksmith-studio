"""`SignupAttribution` — who sent a user, recorded once when they register."""

from __future__ import annotations

from urllib.parse import urlparse

from django.conf import settings
from django.db import models

__all__ = ['SignupAttribution']

DIRECT = '(direct)'


class SignupAttribution(models.Model):
    """The first visit that brought someone, read from its UTM parameters
    and referring site, and saved when they register. Never overwritten:
    credit goes to whoever sent them first."""

    user = models.OneToOneField(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='signup_attribution',
    )
    utm_source = models.CharField(max_length=200, blank=True, db_index=True)
    utm_medium = models.CharField(max_length=200, blank=True)
    utm_campaign = models.CharField(max_length=200, blank=True)
    utm_term = models.CharField(max_length=200, blank=True)
    utm_content = models.CharField(max_length=200, blank=True)
    #: The site that linked them, when it was not one of ours.
    referrer = models.CharField(max_length=500, blank=True)
    #: Where they first landed, path and query.
    landing_path = models.CharField(max_length=500, blank=True)
    first_seen_at = models.DateTimeField(null=True, blank=True)
    #: Who sent them in one word, set from the rest on save (`source_from`),
    #: so the list, its filter and the breakdown all read the same answer.
    source = models.CharField(max_length=500, blank=True, db_index=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-created_at']

    def __str__(self) -> str:
        return f'{self.user_id}: {self.source}'

    def save(self, *args, **kwargs):
        self.source = self.source_from(self.utm_source, self.referrer)
        super().save(*args, **kwargs)

    @staticmethod
    def source_from(utm_source: str, referrer: str) -> str:
        """Who sent them, in one word: the UTM source, else the referring
        site's host, else direct."""
        if utm_source:
            return utm_source
        host = urlparse(referrer).hostname if referrer else ''
        return (host or '').removeprefix('www.') or DIRECT
