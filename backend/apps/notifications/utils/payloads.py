"""Cross-channel notification payload — what a handler produces and
each `NotificationChannel` consumes.

Frozen dataclass so a handler can't accidentally mutate it after
return, and so channel handlers don't reach back into the receipt for
extras (everything they need is on the payload)."""

from __future__ import annotations

from dataclasses import dataclass


@dataclass(frozen=True)
class NotificationPayload:
    """Single payload object — channels pick the fields they care
    about. Email uses subject + html. In-app uses title + body +
    action_url. Future push channels can use title + body too."""

    # Email channel
    email_subject: str
    email_html: str
    email_text: str = ''   # Optional plain-text alternative for clients
                           # that prefer it / for accessibility.

    # In-app + push channels
    in_app_title: str = ''
    in_app_body: str = ''
    action_url: str = ''
