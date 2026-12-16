"""What becomes of a view when the turn that drew it is deleted.

`MessageCanvas.message` is `SET_NULL`, so nothing a conversation does
can take a canvas with it. That is right for a view somebody filed
against a sprint — it belongs to the sprint's record now, and clearing
an old thread should not quietly remove a diagram from the sprint.

It is wrong for every other view. A canvas with no message and no
attachment is reachable from nowhere: not from a thread, because there
is no thread, and not from a sprint, because it was never filed. Left
alone those accumulate silently forever, so they go with the message
they belonged to — which is exactly the behaviour the old `CASCADE`
had, now applied only where nothing else claims the view.

The same rule has to hold from the other end. A view kept alive only by
a sprint that is later deleted becomes unreachable at that moment
instead, so unfiling the last claim on an orphan drops it too. One rule,
stated twice because a canvas can lose its last reader either way: a
view lives while something can still reach it.
"""

from __future__ import annotations

from django.db.models.signals import post_delete, pre_delete

from apps.ai.models import CanvasAttachment, Message, MessageCanvas


def _drop_unfiled_canvases(sender, instance, **kwargs) -> None:
    # `pre_delete` rather than `post_delete`: afterwards the FK has
    # already been nulled, and there is no longer any way to tell which
    # canvases belonged to the message that just went.
    MessageCanvas.objects.filter(
        message=instance, attachments__isnull=True,
    ).delete()


def _drop_unreachable_orphan(sender, instance, **kwargs) -> None:
    """The other end: an orphan whose last filing has just gone.

    Only orphans — a canvas whose message is still there is still
    readable in its thread, and unfiling it from a sprint is a statement
    about the sprint, not about the view.
    """
    MessageCanvas.objects.filter(
        pk=instance.canvas_id, message__isnull=True, attachments__isnull=True,
    ).delete()


def connect() -> None:
    pre_delete.connect(
        _drop_unfiled_canvases,
        sender=Message,
        dispatch_uid='ai-canvas-retention',
    )
    post_delete.connect(
        _drop_unreachable_orphan,
        sender=CanvasAttachment,
        dispatch_uid='ai-canvas-retention-orphan',
    )
