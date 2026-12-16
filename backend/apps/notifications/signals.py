"""Notifications app signal receivers.

Owns the cross-app triggers that don't live with the domain that
created the event (auth-grade welcome on sign-in, task-comment
fan-out when another human writes on the apprentice's ticket).
The handler classes under `handlers/` do the rendering; this
module is purely the "some domain row was written → call the
dispatcher" bridge.

The dispatcher's unique constraint on `(user, event, subject_id)`
debounces follow-up events; the subject id picked by each receiver
controls that grain.
"""

from __future__ import annotations

import logging

from django.contrib.auth.signals import user_logged_in
from django.db.models.signals import post_save
from django.dispatch import receiver

logger = logging.getLogger(__name__)


@receiver(user_logged_in)
def _welcome_on_login(sender, request, user, **kwargs) -> None:
    """Sign-in welcome trigger. MUST NOT raise — Django's login flow
    runs this receiver synchronously, so a notifications outage cannot
    be allowed to break authentication."""
    if user is None:
        return
    try:
        from apps.notifications.enums import NotificationEvent
        from apps.notifications.models import NotificationReceipt
        from apps.notifications.services import NotificationDispatcher
    except Exception:  # noqa: BLE001 — optional dependency at boot
        return
    try:
        # Cheap pre-check: dispatcher would dedupe anyway, but a quick
        # exists() saves the txn + prerender + Celery enqueue on every
        # post-first-login session.
        if NotificationReceipt.objects.filter(
            user=user,
            event_kind=NotificationEvent.ACCOUNT_WELCOME.value,
            subject_id=str(user.id),
        ).exists():
            return
        NotificationDispatcher().dispatch(
            user=user,
            event=NotificationEvent.ACCOUNT_WELCOME,
            subject_id=str(user.id),
            context={'user_id': str(user.id)},
        )
    except Exception:  # noqa: BLE001 — login must never break
        logger.exception(
            'ACCOUNT_WELCOME dispatch failed for user=%s', user.pk,
        )


def _notify_on_comment(sender, instance, created, **kwargs) -> None:
    """Fire `TASK_COMMENT_POSTED` when another human writes a
    comment on a task — the assigned member (or its creator, or the
    project owner) hears about it.

    Skips:
      * Updates (only newly-created comments).
      * Agent-authored comments (agents talk to the user directly).
      * Comments on subjects other than Task.
      * Comments authored by the recipient themselves.

    The signal MUST NOT raise — a notifications failure cannot be
    allowed to break the originating comment write. Catch-all and log."""
    if not created:
        return
    if instance.author_agent_slug:
        return
    if not instance.author_user_id:
        return
    try:
        from django.contrib.contenttypes.models import ContentType

        from apps.sprints.models import Task

        from apps.notifications.enums import NotificationEvent
        from apps.notifications.handlers.tasks.helpers import author_label, task_owner
        from apps.notifications.utils.snippet import snippet
        from apps.notifications.services import NotificationDispatcher
        from apps.notifications.utils import project_notification_context
    except Exception:  # noqa: BLE001 — optional dependency at boot
        return
    try:
        task_ct = ContentType.objects.get_for_model(Task)
        if instance.subject_type_id != task_ct.id:
            return
        task = (
            Task.objects
            .select_related('sprint__project')
            .filter(pk=instance.subject_id)
            .first()
        )
        if task is None:
            return
        recipient = task_owner(task)
        if recipient is None:
            return
        if instance.author_user_id == recipient.id:
            return
        # Subject id grain: one notification per task per author per
        # day, so a chatty back-and-forth doesn't spam the inbox.
        author = author_label(instance)
        bucket = instance.created_at.strftime('%Y%m%d')
        subject_id = f'{task.pk}:{author}:{bucket}'
        NotificationDispatcher().dispatch(
            user=recipient,
            event=NotificationEvent.TASK_COMMENT_POSTED,
            subject_id=subject_id,
            context=project_notification_context(
                task.sprint.project,
                comment_id=str(instance.pk),
                task_id=str(task.pk),
                sprint_id=str(task.sprint_id),
                author=author,
                snippet=snippet(instance.body),
            ),
        )
    except Exception:  # noqa: BLE001 — never crash the write path
        logger.exception(
            'TASK_COMMENT_POSTED dispatch failed for comment=%s',
            getattr(instance, 'pk', None),
        )


def _connect_comment_signal() -> None:
    """Connect lazily — the Comment model lives in `apps.comments`,
    which may not be loaded when this module is first imported. Called
    from `NotificationsConfig.ready()` after the app registry is
    populated.
    """
    from apps.comments.models import Comment

    post_save.connect(
        _notify_on_comment,
        sender=Comment,
        dispatch_uid='notifications.task_comment_posted',
    )
