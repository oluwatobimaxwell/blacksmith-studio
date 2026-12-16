"""`DesignReviewImage` — a screenshot or recording kept with a design review."""

from __future__ import annotations

from django.db import models

from utils.models import BaseModel

from apps.sprints.models.design_review import DesignReview

__all__ = ['DesignReviewImage']


class DesignReviewImage(BaseModel):
    review = models.ForeignKey(DesignReview, on_delete=models.CASCADE, related_name='images')
    #: The bucket key, which carries the original file name.
    file = models.FileField(max_length=512)
    original_name = models.CharField(max_length=255)
    content_type = models.CharField(max_length=128, blank=True, default='')
    size = models.PositiveIntegerField(default=0)

    class Meta:
        ordering = ['created_at']
