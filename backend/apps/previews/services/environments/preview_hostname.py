"""The address a project's preview answers on."""

from __future__ import annotations

from django.utils.text import slugify

from apps.projects.models import Project

from apps.previews.models import PreviewEnvironment

__all__ = ['PreviewHostname']


class PreviewHostname:
    NAME_LENGTH = 40

    def slug_for(self, project: Project) -> str:
        name = slugify(project.name)[:self.NAME_LENGTH].strip('-') or 'app'
        suffix = project.id.hex
        for length in (6, 10, 32):
            slug = f'{name}-{suffix[:length]}'
            if not PreviewEnvironment.objects.filter(slug=slug).exists():
                return slug
        return f'p-{suffix}'
