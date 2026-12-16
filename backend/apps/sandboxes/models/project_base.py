"""`ProjectBase` — a project's ready box, kept in the bucket.

The default branch with its toolchains and dependencies installed, so a
ticket's first box starts from it rather than from an empty clone. One per
project, replaced when the default branch moved, checked at most daily.
"""

from __future__ import annotations

from django.db import models

from utils.models import BaseModel

__all__ = ['ProjectBase']


class ProjectBase(BaseModel):
    project = models.OneToOneField('projects.Project', on_delete=models.CASCADE, related_name='sandbox_base')
    #: The default branch it was built on, and the commit.
    branch = models.CharField(max_length=255, blank=True, default='')
    sha = models.CharField(max_length=40, blank=True, default='')
    #: The key its archive is sealed with, itself sealed with the instance's.
    #: Empty until the first build is in the bucket.
    archive_secret = models.TextField(blank=True, default='')
    bytes = models.BigIntegerField(default=0)
    built_at = models.DateTimeField(null=True, blank=True)
    #: When a build was last asked for: what keeps it to one a day, and how
    #: long the project has gone without a fresh box.
    checked_at = models.DateTimeField(null=True, blank=True)

    def __str__(self) -> str:
        return f'base of {self.project_id} at {self.sha[:7] or "nothing"}'

    @property
    def is_usable(self) -> bool:
        return bool(self.archive_secret and self.sha)

    @property
    def object_key(self) -> str:
        return self.key_for(self.project_id, self.sha)

    @staticmethod
    def key_for(project_id: object, sha: str) -> str:
        return f'bases/{project_id}/{sha}.tar.zst.sealed'
