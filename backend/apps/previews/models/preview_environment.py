"""`PreviewEnvironment` — a project's one live copy on the preview node.

The row is a claim; the preview host is the truth. `PreviewSync` reads
the host and brings the row back in line: a container a visitor woke,
a node that rebooted, an environment nobody visits any more.
"""

from __future__ import annotations

from django.conf import settings
from django.db import models
from django.utils import timezone

from utils.models import BaseModel

from apps.previews.enums import PreviewState

__all__ = ['PreviewEnvironment']


class PreviewEnvironment(BaseModel):
    project = models.OneToOneField(
        'projects.Project',
        on_delete=models.CASCADE,
        related_name='preview',
    )
    #: The leftmost label of its hostname. Kept once chosen, so the
    #: address survives the project being renamed.
    slug = models.SlugField(max_length=63, unique=True)
    state = models.CharField(
        max_length=16,
        choices=PreviewState.choices,
        default=PreviewState.IDLE,
    )
    live_release = models.ForeignKey(
        'previews.PreviewRelease',
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='+',
    )
    #: Whether a push to the default branch deploys. The platform-wide
    #: `PREVIEW_PUSH_DEPLOYS` still has to allow it.
    auto_deploy = models.BooleanField(default=True)
    last_deployed_at = models.DateTimeField(null=True, blank=True)
    #: When the app last received traffic, as far as the host can tell.
    last_visited_at = models.DateTimeField(null=True, blank=True)
    #: The app containers' received bytes at the last sync. A change
    #: is a visit.
    received_bytes = models.BigIntegerField(default=0)
    slept_at = models.DateTimeField(null=True, blank=True)
    #: When the workspace's plan stopped allowing previews (`PreviewPlan`).
    #: Removed after the days an expired trial's are kept; a plan that
    #: allows them again clears it.
    withdrawn_at = models.DateTimeField(null=True, blank=True)
    #: Held on the host: asleep, and a visit shows a paused page rather
    #: than waking it. Set while the preview is withdrawn.
    held = models.BooleanField(default=False)
    #: The engine the preview's database runs. PostgreSQL only, for now.
    database = models.CharField(max_length=20, choices=[('postgres', 'PostgreSQL')], default='postgres')
    #: The database volume's size at the last nightly check.
    database_bytes = models.BigIntegerField(default=0)
    #: When the database first measured at its size's limit. Deploys are
    #: refused until it is back under, or the plan's size is bigger.
    database_full_at = models.DateTimeField(null=True, blank=True)
    #: Where each addon answered at the last deploy, as the host said:
    #: kind → {host, port}. Lets the variables the preview sets be shown
    #: with their real values between deploys.
    addons = models.JSONField(default=dict, blank=True)

    class Meta:
        ordering = ['-created_at']

    def __str__(self) -> str:
        return f'PreviewEnvironment({self.slug})'

    def mark_awake(self) -> None:
        """Running again, because somebody came to it."""
        self.state = PreviewState.LIVE
        self.slept_at = None
        self.last_visited_at = timezone.now()
        self.save(update_fields=['state', 'slept_at', 'last_visited_at', 'updated_at'])

    def mark_asleep(self) -> None:
        self.state = PreviewState.SLEEPING
        self.slept_at = timezone.now()
        self.save(update_fields=['state', 'slept_at', 'updated_at'])

    @property
    def hostname(self) -> str:
        return f'{self.slug}.{settings.PREVIEW_DOMAIN}'

    @property
    def url(self) -> str:
        return f'{settings.PREVIEW_SCHEME}://{self.hostname}'

    @property
    def ref(self) -> str:
        return self.id.hex
