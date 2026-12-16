from django.db import models

from utils.models import BaseModel

__all__ = ['ProjectTemplate']


class ProjectTemplate(BaseModel):
    name = models.CharField(max_length=80)
    slug = models.SlugField(max_length=80, unique=True)
    description = models.TextField()
    stack = models.CharField(max_length=80, blank=True, default='')
    source_repo_full_name = models.CharField(max_length=200)
    # Public URL to the project's logo. Curated by admins — could be a
    # CDN URL, an S3 URL, anything publicly fetchable. Blank renders a
    # generic placeholder on the FE.
    logo_url = models.URLField(blank=True, default='')
    display_order = models.PositiveIntegerField(default=0)
    is_published = models.BooleanField(default=True)

    class Meta:
        ordering = ['display_order', 'name']
        indexes = [
            models.Index(fields=['is_published', 'display_order']),
        ]

    def __str__(self) -> str:
        return f'{self.name} ({self.source_repo_full_name})'
