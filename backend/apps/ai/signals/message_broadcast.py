"""Post-save hook that fans a freshly-created `Message` out to the
per-user inbox groups (see `apps.ai.services.message_push`).

Connected from `AiConfig.ready` so the receiver installs once the app
registry is ready. Only `created=True` saves broadcast — later edits
(e.g. streaming token appends that re-save the same row) must not
re-notify. `broadcast_new_message` itself filters to real
conversational turns and defers the fan-out to `transaction.on_commit`,
so this receiver just gates on creation.
"""

from __future__ import annotations

from django.db.models.signals import post_save

from apps.ai.models import Message
from apps.ai.services.message_push import broadcast_new_message


def _on_message_created(sender, instance, created, **kwargs) -> None:
    if not created:
        return
    broadcast_new_message(instance)


def connect() -> None:
    post_save.connect(
        _on_message_created,
        sender=Message,
        dispatch_uid='ai-message-broadcast',
    )
