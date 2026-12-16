"""Previews reacting to the rest of the product: an environment's row
going (a deleted project cascades here too), pushes to a repository, and
a workspace's trial expiring; and the project's tabs told each time a
preview or a release is written, however it was."""

from __future__ import annotations

from django.db import transaction
from django.db.models.signals import post_delete, post_save
from django.dispatch import receiver

from apps.billing.signals import workspace_expired
from apps.github.signals import push_received

from apps.previews.models import PreviewEnvironment, PreviewRelease
from apps.previews.services.preview_events import PreviewEvents

__all__ = ['connect']


@receiver(post_delete, sender=PreviewEnvironment, dispatch_uid='previews.remove_from_host')
def _remove_from_host(sender, instance: PreviewEnvironment, **kwargs) -> None:
    from apps.previews.tasks import remove_environment

    ref = instance.ref
    transaction.on_commit(lambda: remove_environment.delay(ref))


@receiver(post_save, sender=PreviewEnvironment, dispatch_uid='previews.tell_environment_saved')
@receiver(post_delete, sender=PreviewEnvironment, dispatch_uid='previews.tell_environment_deleted')
def _tell_environment(sender, instance: PreviewEnvironment, **kwargs) -> None:
    PreviewEvents.changed(instance.project_id)


@receiver(post_save, sender=PreviewRelease, dispatch_uid='previews.tell_release_saved')
def _tell_release(sender, instance: PreviewRelease, **kwargs) -> None:
    PreviewEvents.changed(
        PreviewEnvironment.objects.filter(pk=instance.environment_id).values_list('project_id', flat=True).first(),
    )


@receiver(push_received, dispatch_uid='previews.deploy_on_push')
def _deploy_on_push(sender, *, repo_full_name: str, ref: str, default_branch: str, after: str,
                    message: str, author: str, **kwargs) -> None:
    from apps.previews.services import PreviewDeploys, SourceCommit

    PreviewDeploys().on_push(
        repo_full_name=repo_full_name,
        ref=ref,
        default_branch=default_branch,
        commit=SourceCommit(sha=after, branch=ref.removeprefix('refs/heads/'), message=message, author=author),
    )


@receiver(workspace_expired, dispatch_uid='previews.sleep_on_expiry')
def _sleep_on_expiry(sender, *, organization, **kwargs) -> None:
    from apps.previews.services import WithdrawnPreviews

    WithdrawnPreviews().sleep(organization)


def connect() -> None:
    """Importing this module registers the receivers."""
