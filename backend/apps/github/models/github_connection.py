from django.conf import settings
from django.db import models
from django.utils import timezone

from utils.models import BaseModel

__all__ = ['GithubConnection']


class GithubConnection(BaseModel):
    """One apprentice's GitHub grant.

    We authenticate as a **GitHub App**, so `access_token` is a
    user-to-server token (`ghu_*`). Those expire — eight hours by
    default — and come with a `refresh_token` good for six months.
    Both halves are stored so an expiring token renews itself instead
    of dropping the apprentice back onto the reconnect screen twice a
    day.

    `refresh_token` is blank for rows created before renewal existed,
    and for any App configured with token expiry turned off (GitHub
    then issues a non-expiring token and no refresh token at all). A
    blank refresh token is not an error state — it means "nothing to
    renew", which is why expiry is read through `is_expiring` rather
    than assumed.
    """

    user = models.OneToOneField(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='github_connection',
    )
    access_token = models.CharField(max_length=255)
    #: Blanked by the credential layer's self-heal once GitHub rejects
    #: the grant outright, which is how every read site tells a live
    #: connection from a dead one.
    refresh_token = models.CharField(max_length=255, blank=True, default='')
    #: When GitHub says `access_token` stops working. Null means the
    #: App issues non-expiring tokens, or the row predates renewal.
    expires_at = models.DateTimeField(null=True, blank=True)
    #: When the refresh token itself dies (six months out). Past this,
    #: renewal is impossible and the apprentice reconnects by hand.
    refresh_token_expires_at = models.DateTimeField(null=True, blank=True)
    scope = models.CharField(max_length=255, blank=True, default='')
    github_user_id = models.BigIntegerField()
    github_username = models.CharField(max_length=150)
    github_avatar_url = models.URLField(blank=True, default='')

    class Meta:
        ordering = ['-created_at']

    def __str__(self) -> str:
        return f'{self.user_id} → github:{self.github_username}'

    def is_expiring(self, *, within_seconds: int = 300) -> bool:
        """True when the access token is spent, or close enough that
        handing it to a caller would be a coin flip.

        The margin covers the gap between minting a credential and the
        request that uses it actually reaching GitHub — a token with
        four seconds left passes a naive check and 401s in flight."""
        if self.expires_at is None:
            return False
        margin = timezone.timedelta(seconds=within_seconds)
        return timezone.now() + margin >= self.expires_at

    def can_refresh(self) -> bool:
        """True when there is a live refresh token to renew with."""
        if not self.refresh_token:
            return False
        if self.refresh_token_expires_at is None:
            return True
        return timezone.now() < self.refresh_token_expires_at
