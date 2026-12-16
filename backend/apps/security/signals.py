"""A push to a project's default branch scans it again."""

from __future__ import annotations

from django.dispatch import receiver

from apps.github.signals import push_received

__all__ = ['connect']


@receiver(push_received, dispatch_uid='security.scan_on_push')
def _scan_on_push(sender, *, repo_full_name: str, ref: str, default_branch: str, **kwargs) -> None:
    from apps.projects.models import Project

    from apps.security.enums import ScanTrigger
    from apps.security.services import SecurityScans

    if not default_branch or ref != f'refs/heads/{default_branch}':
        return
    scans = SecurityScans()
    for project in Project.objects.filter(repo_full_name__iexact=repo_full_name):
        scans.request(project, trigger=ScanTrigger.PUSH)


def connect() -> None:
    """Importing this module registers the receiver; `ready()` calls this so it reads as intent."""
