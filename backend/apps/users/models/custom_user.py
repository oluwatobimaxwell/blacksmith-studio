from django.contrib.auth.models import AbstractUser
from django.db import models

from apps.users.models.managers import CustomUserManager


# Resolved lazily: `apps.projects.models` reaches into `apps.ai` at
# import time, and the user model must not drag either of them in at
# app-load. Django 5 accepts a callable here and stores the reference
# rather than the resolved list, so migrations stay stable when the
# vocabulary grows.
def _archetype_choices():
    from apps.projects.models import Archetype
    return Archetype.choices


def _specialization_choices():
    from apps.projects.models import Specialization
    return Specialization.choices


class CustomUser(AbstractUser):
    """Custom user model — email is the primary identifier.

    Federated identity: `firebase_uid` is the stable per-user
    identifier issued by Firebase Auth. We index it because it's the
    primary lookup key during the Firebase ID-token exchange (email
    can change on social accounts; `firebase_uid` doesn't).
    """

    username = None
    email = models.EmailField('email address', unique=True)
    first_name = models.CharField('first name', max_length=150)
    last_name = models.CharField('last name', max_length=150, blank=True)
    # Their photo, wherever the app shows them: the bucket key of an
    # attached `profile_photo` upload. Blank shows their initials.
    photo = models.FileField(max_length=512, blank=True, default='')
    # The CV on their profile: the bucket key of an attached `profile_cv`
    # upload, and its words once read, personal details out.
    cv = models.FileField(max_length=512, blank=True, default='')
    cv_text = models.TextField(blank=True, default='')

    firebase_uid = models.CharField(
        max_length=128, blank=True, default='', db_index=True,
    )
    timezone = models.CharField(max_length=64, blank=True, default='')
    availability = models.JSONField(default=dict, blank=True)

    # ── training identity ────────────────────────────────────────────
    # Who this person is training to become, held once for the account
    # rather than answered again per project. A project stamps its own
    # copy at creation (`Project.archetype`, and the owner's
    # `ProjectMembership`), so changing this later shapes the next
    # project without rewriting the history of past ones.
    #
    # Blank until they answer. `Project` creation falls back to asking
    # only when it finds nothing here.
    archetype = models.CharField(
        max_length=32, blank=True, default='', choices=_archetype_choices,
    )
    specialization = models.CharField(
        max_length=32, blank=True, default='',
        choices=_specialization_choices,
    )

    USERNAME_FIELD = 'email'
    REQUIRED_FIELDS = ['first_name']

    objects = CustomUserManager()

    class Meta:
        verbose_name = 'user'
        verbose_name_plural = 'users'
        ordering = ['-date_joined']

    @property
    def public_name(self) -> str:
        """How they are named where anyone can see them: their name, or
        the start of their email when they have not given one."""
        full = f'{(self.first_name or "").strip()} {(self.last_name or "").strip()}'.strip()
        return full or self.email.split('@')[0]

    @property
    def avatar_url(self) -> str:
        """Their photo's address, or '' to draw their initials."""
        return self.photo.url if self.photo else ''

    @property
    def cv_url(self) -> str:
        """The address of the CV on their profile, or '' when there is none."""
        return self.cv.url if self.cv else ''

    def __str__(self):
        return self.email
