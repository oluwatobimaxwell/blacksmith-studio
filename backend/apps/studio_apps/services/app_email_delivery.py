"""`AppEmailDelivery` — the mail worker's half of an app's email: sent, or not, and said so on its row."""

from __future__ import annotations

from django.utils import timezone

from apps.notifications.emails.app_email_message import AppEmailMessage
from apps.studio_apps.models import AppEmail, AppEmailState
from apps.studio_apps.services.app_email_unsubscribe import AppEmailUnsubscribe

__all__ = ['AppEmailDelivery']


class AppEmailDelivery:
    def deliver(self, email_id: str) -> None:
        """Send it, once: a row no longer queued was sent or settled already. An address that unsubscribed while it
        waited is not sent to. A mail server's refusal raises, for the worker to try again (`fail` gives up)."""
        email = (
            AppEmail.objects.select_related('installation__organization', 'installation__version')
            .filter(pk=email_id, state=AppEmailState.QUEUED)
            .first()
        )
        if email is None:
            return
        organization = email.installation.organization
        unsubscribe = AppEmailUnsubscribe()
        if unsubscribe.unsubscribed(organization.pk, [email.to_address]):
            self._settle(email_id, AppEmailState.SUPPRESSED)
            return
        AppEmailMessage(
            to=email.to_address,
            app_name=email.installation.version.declared.name,
            workspace_name=organization.name,
            subject=email.subject,
            text=email.text,
            action_label=email.action_label,
            action_url=email.action_url,
            unsubscribe_url=unsubscribe.url(organization.pk, email.to_address),
        ).send()
        self._settle(email_id, AppEmailState.SENT, sent_at=timezone.now())

    def fail(self, email_id: str, error: str) -> None:
        """Given up on: the mail server would not take it."""
        self._settle(email_id, AppEmailState.FAILED, error=error[:500])

    @staticmethod
    def _settle(email_id: str, state: str, **fields) -> None:
        AppEmail.objects.filter(pk=email_id, state=AppEmailState.QUEUED).update(state=state, **fields)
