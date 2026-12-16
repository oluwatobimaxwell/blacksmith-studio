"""`GitGrant` — what one sandbox may do on GitHub, and for how long."""

from __future__ import annotations

from django.conf import settings
from django.db import models

from apps.sandboxes.models.sandbox_grant import SandboxGrant
from apps.sandboxes.models.sandbox_grant_queryset import SandboxGrantQuerySet

__all__ = ['GitGrant']


class GitGrant(SandboxGrant):
    """A sandbox's pass through the git gate: read its project's
    repository, and push to one branch of it.

    The container holds the grant, never a GitHub credential. The gate
    holds the credential, checks the grant, and refuses any push that
    would change a ref other than `branch`. A grant that leaks can do
    no more than the run it was made for.
    """

    sandbox = models.ForeignKey(
        'sandboxes.Sandbox', on_delete=models.CASCADE, related_name='git_grants',
    )
    project = models.ForeignKey(
        'projects.Project', on_delete=models.CASCADE, related_name='git_grants',
    )
    #: Whose credential the gate falls back to when the project has no
    #: App installation. Null when there is nobody to act as.
    actor = models.ForeignKey(
        settings.AUTH_USER_MODEL, null=True, blank=True, on_delete=models.SET_NULL, related_name='+',
    )
    #: The one branch a push may change, without `refs/heads/`.
    branch = models.CharField(max_length=255)

    objects = SandboxGrantQuerySet.as_manager()

    def __str__(self) -> str:
        return f'{self.project_id} → {self.branch}'

    @property
    def is_live(self) -> bool:
        """Not past its sandbox either: a worker killed mid-run never
        revokes its grant, and its container is gone."""
        return super().is_live and self.sandbox.is_live
