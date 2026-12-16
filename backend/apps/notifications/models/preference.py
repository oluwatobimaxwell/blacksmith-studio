"""`NotificationPreference` — per-user, per-category email opt-out.

Five categories (`NotificationCategory`). Default is `email_enabled
= True` — users opt out, not in. In-app delivery is unconditional;
this row only gates the email channel.

Auth / billing / academy emails bypass this — they're not part of
any category and ship regardless.
"""

from __future__ import annotations

from django.conf import settings
from django.db import models

from utils.models import BaseModel

from apps.notifications.enums import NotificationCategory


class NotificationPreference(BaseModel):
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='notification_preferences',
    )
    category = models.CharField(
        max_length=32,
        choices=NotificationCategory.choices,
    )
    email_enabled = models.BooleanField(default=True)

    class Meta:
        constraints = [
            models.UniqueConstraint(
                fields=['user', 'category'],
                name='unique_preference_per_category',
            ),
        ]
        indexes = [
            models.Index(fields=['user', 'category']),
        ]

    def __str__(self) -> str:
        state = 'on' if self.email_enabled else 'off'
        return f'{self.user_id} · {self.category} · email {state}'

    @classmethod
    def email_enabled_for(
        cls, *, user, category: str,
    ) -> bool:
        """Return the user's email setting for this category. Missing
        row = default True (opt-out model)."""
        row = cls.objects.filter(user=user, category=category).first()
        if row is None:
            return True
        return row.email_enabled
