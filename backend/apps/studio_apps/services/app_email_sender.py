"""`AppEmailSender` — email an app sends to any address, with Studio's mail, as its workspace."""

from __future__ import annotations

from typing import Any

from django.db import transaction

from apps.studio_apps.models import AppEmail, AppEmailState, AppInstallation
from apps.studio_apps.services.app_email_caps import AppEmailCaps
from apps.studio_apps.services.app_email_unsubscribe import AppEmailUnsubscribe

__all__ = ['AppEmailSender']


class AppEmailSender:
    """For an installation given `email:send`, which the views' permissions check. Each address gets its own email,
    in Studio's template with the app's words, so an app cannot send what Studio would not: no HTML of its own, no
    address but Studio's to send from, and a way out in every one. An address that unsubscribed from the workspace is
    kept but not sent to; one already sent this `key` is not sent it again; the day's caps (`AppEmailCaps`) hold for
    the rest. The mail worker sends them (`send_app_email`)."""

    def __init__(self, installation: AppInstallation, *, sent_by: Any = None) -> None:
        self._installation = installation
        self._sent_by = sent_by

    def send(
        self, *, to: list[str], subject: str, text: str, action: dict[str, str] | None = None, key: str = ''
    ) -> list[AppEmail]:
        """One email per address, in the order given: those sent this `key` before, then the rest as just made."""
        installation = self._installation
        addresses = list(dict.fromkeys(address.strip().lower() for address in to))
        before = self._sent_before(key, addresses)
        fresh = [address for address in addresses if address not in before]
        unsubscribed = AppEmailUnsubscribe.unsubscribed(installation.organization_id, fresh)
        AppEmailCaps(installation).check([address for address in fresh if address not in unsubscribed])
        action = action or {}
        made = AppEmail.objects.bulk_create(
            AppEmail(
                installation=installation,
                sent_by=self._sent_by,
                to_address=address,
                subject=subject,
                text=text,
                action_label=action.get('label', ''),
                action_url=action.get('url', ''),
                key=key,
                state=AppEmailState.SUPPRESSED if address in unsubscribed else AppEmailState.QUEUED,
            )
            for address in fresh
        )
        queued = [str(email.pk) for email in made if email.state == AppEmailState.QUEUED]
        if queued:
            transaction.on_commit(lambda: self._queue(queued))
        made_for = {email.to_address: email for email in made}
        return [before.get(address) or made_for[address] for address in addresses]

    def _sent_before(self, key: str, addresses: list[str]) -> dict[str, AppEmail]:
        if not key:
            return {}
        rows = AppEmail.objects.filter(installation=self._installation, key=key, to_address__in=addresses)
        return {row.to_address: row for row in rows}

    @staticmethod
    def _queue(email_ids: list[str]) -> None:
        from apps.studio_apps.tasks import send_app_email

        for email_id in email_ids:
            send_app_email.delay(email_id)
