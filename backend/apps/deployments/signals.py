"""What the deployments app does when GitHub says a branch moved: a push deploys its feature environment again, and a
pull request merged or closed takes its branch down."""

from __future__ import annotations

from django.db import transaction
from django.dispatch import receiver

from apps.github.signals import pull_request_closed, push_received

__all__ = ['connect']


@receiver(push_received, dispatch_uid='deployments.redeploy_branch_on_push')
def _redeploy_on_push(sender, *, repo_full_name: str, ref: str, **kwargs) -> None:
    """Queued only for a branch up on a feature environment: most pushes are to branches nobody deployed."""
    from apps.deployments.services import FeatureEnvironments
    from apps.deployments.tasks import redeploy_branch

    if not ref.startswith('refs/heads/'):
        return
    branch = ref.removeprefix('refs/heads/')
    if FeatureEnvironments.is_up_on(repo_full_name, branch):
        transaction.on_commit(lambda: redeploy_branch.delay(repo_full_name, branch))


@receiver(pull_request_closed, dispatch_uid='deployments.take_branch_down_on_close')
def _take_down_on_close(sender, *, repo_full_name: str, head_branch: str, **kwargs) -> None:
    from apps.deployments.services import FeatureEnvironments

    FeatureEnvironments.on_pull_request_closed(repo_full_name, head_branch)


def connect() -> None:
    """Importing this module registers the receivers."""
