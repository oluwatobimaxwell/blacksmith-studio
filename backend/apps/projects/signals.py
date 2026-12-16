"""What must happen around a project row's lifecycle, whoever drives it.

A receiver rather than a view override because deletion has more than
one door: the owner's DELETE, the admin console, a cascade from a
deleted user, a shell. The checkout on `/workspace` outlives the row
through all of them unless something here says otherwise.
"""

from __future__ import annotations

from django.db import transaction
from django.db.models.signals import post_delete, post_save, pre_delete
from django.dispatch import Signal, receiver

from apps.github.signals import push_received

from apps.projects.models import Project, ProjectDocument

__all__ = ['connect', 'member_joining', 'member_setup_completed']

#: Sent when someone finishes setting up on a project: their plan is
#: accepted after the EM interview. Owners and members alike, every
#: time, so a listener must be idempotent.
member_setup_completed = Signal()

#: Sent with `project` and `user` when someone joins with no interview. A listener may set them up its own way, finishing
#: their join, or raise `JoinRefused`.
member_joining = Signal()


@receiver(post_delete, sender=Project, dispatch_uid='projects.remove_codebase')
def _remove_codebase_on_delete(sender, instance: Project, **kwargs) -> None:
    """Queue removal of the project's on-disk clone once the delete
    commits. On commit, not immediately: a rolled-back delete must not
    cost a live project its checkout. The task is idempotent and runs
    where `/workspace` is writable."""
    from apps.ai.tasks.remove_codebase import run_codebase_remove

    project_id = str(instance.id)
    transaction.on_commit(lambda: run_codebase_remove.delay(project_id))


@receiver(push_received, dispatch_uid='projects.refresh_codebase_on_push')
def _refresh_codebase_on_push(sender, *, repo_full_name: str, **kwargs) -> None:
    """A push makes the clones of its repository stale: the studio searches a
    ticket's branch in the clone, so it is fetched again."""
    from apps.projects.services.checkout_refresh import CheckoutRefresh

    CheckoutRefresh().on_push(repo_full_name)


@receiver(post_save, sender=ProjectDocument, dispatch_uid='projects.document_saved')
@receiver(post_delete, sender=ProjectDocument, dispatch_uid='projects.document_deleted')
def _announce_document(sender, instance: ProjectDocument, created: bool | None = None, **kwargs) -> None:
    """Every open list of the project's docs, and the doc's own page, reads again: whoever saved it, a person or a
    teammate, and however."""
    from apps.realtime_v2.bus import RealtimeBus

    action = 'deleted' if created is None else 'saved'
    RealtimeBus.document.publish(instance.project_id, action, document_id=str(instance.pk))


@receiver(pre_delete, sender=ProjectDocument, dispatch_uid='projects.document_chats_closed')
def _close_artifact_chats(sender, instance: ProjectDocument, origin=None, **kwargs) -> None:
    """The chats asked from inside it end with it, their sandboxes taken away. Not when its project is deleted, whose
    chats go with it."""
    from apps.sprints.services.chats.artifact_chats import ArtifactChats

    if isinstance(origin, Project):
        return
    ArtifactChats().close(instance)


@receiver(post_delete, sender=ProjectDocument, dispatch_uid='projects.document_file_deleted')
def _discard_artifact_file(sender, instance: ProjectDocument, **kwargs) -> None:
    """A page's HTML is the page's alone: it leaves the bucket with it. An uploaded file is left as it was."""
    from apps.projects.artifacts import ArtifactFiles
    from apps.projects.models import DocumentFormat

    if instance.format == DocumentFormat.PAGE:
        ArtifactFiles().discard_replaced(instance.file.name, '')


def connect() -> None:
    """Importing this module registers the receivers; the explicit hook
    mirrors `apps.ai.signals` so `ready()` reads as intent."""
