"""Email classes for academy manager + enrollment invitations.

Class-per-template — each call site instantiates the matching class
and calls `.send()`. Designed to share the visual language of the
notification emails: each class renders a Django template that
extends `notifications/email/base.html`, then ships both a plain-
text body (for clients that don't load HTML) and an HTML
alternative via `EmailMultiAlternatives`.

Pre-account invite emails can't go through the notification
dispatcher (it requires a CustomUser; invitees don't have an
account yet) — those keep going via this direct path. Post-account
events (`accepted` / `revoked`) could be folded into the dispatcher
later; today they ride the same direct sender for consistency.
"""

from __future__ import annotations

from dataclasses import dataclass
from typing import Any

from django.core.mail import EmailMultiAlternatives
from django.template.loader import render_to_string

from apps.notifications.emails.email_product import EmailProduct
from utils.email_text import EmailText


@dataclass(frozen=True)
class _AcademyEmail:
    """Base — `recipient` is any row with `user`, `user_id`,
    `invited_email`, `organization`, `invite_expires_at` (manager or
    enrollment)."""

    recipient: Any

    def _to(self) -> str:
        r = self.recipient
        return r.user.email if r.user_id else r.invited_email

    @property
    def _product(self) -> EmailProduct:
        return EmailProduct.opening(self._site_url())

    def _site_url(self) -> str:
        """The app the workspace is used in."""
        from apps.organizations.workspace import Workspace

        return Workspace(self.recipient.organization).app_url

    def _send_template(
        self,
        *,
        subject: str,
        template: str,
        context: dict[str, Any],
    ) -> None:
        """Render the given template + send as HTML with a plain-text
        fallback derived from the HTML. The template should extend
        `notifications/email/base.html` so every org-flavoured email
        shares the brand chrome with the notification emails.
        """
        from apps.users.services import LeavingAccounts

        # An account set to be deleted gets nothing more.
        if LeavingAccounts.leaving_emails([self._to()]):
            return
        context = {'site_url': self._site_url(), **context}
        html = render_to_string(template, context)
        text = EmailText.from_html(html)
        message = EmailMultiAlternatives(
            subject=subject,
            body=text,
            from_email=self._product.sender,
            to=[self._to()],
        )
        message.attach_alternative(html, 'text/html')
        message.send(fail_silently=False)


# ── manager emails ─────────────────────────────────────────────────────

@dataclass(frozen=True)
class ManagerInviteEmail(_AcademyEmail):
    invite_url: str = ''

    def send(self) -> None:
        m = self.recipient
        org = m.organization
        subject = f"You're invited to manage {org.name} on {self._product.name}"
        self._send_template(
            subject=subject,
            template='organizations/email/manager_invite.html',
            context={
                'subject': subject,
                'org_name': org.name,
                'role_label': m.get_role_display(),
                'invite_url': self.invite_url,
                'cta_url': self.invite_url,
                'cta_label': 'Accept invite',
                'invite_expires_at': m.invite_expires_at,
            },
        )


@dataclass(frozen=True)
class ManagerInviteAcceptedEmail(_AcademyEmail):
    org_url: str = ''

    def send(self) -> None:
        org = self.recipient.organization
        subject = f"Welcome to {org.name}"
        self._send_template(
            subject=subject,
            template='organizations/email/manager_accepted.html',
            context={
                'subject': subject,
                'org_name': org.name,
                'cta_url': self.org_url or self._site_url(),
                'cta_label': 'Open admin',
            },
        )


@dataclass(frozen=True)
class ManagerRevokedEmail(_AcademyEmail):
    def send(self) -> None:
        org = self.recipient.organization
        subject = f"Your manager access to {org.name} has ended"
        self._send_template(
            subject=subject,
            template='organizations/email/manager_revoked.html',
            context={
                'subject': subject,
                'org_name': org.name,
                'cta_url': self._site_url(),
                'cta_label': f'Open {self._product.name}',
            },
        )


# ── enrollment emails ──────────────────────────────────────────────────

@dataclass(frozen=True)
class EnrollmentInviteEmail(_AcademyEmail):
    invite_url: str = ''

    def send(self) -> None:
        from apps.organizations.services.invite_wording import InviteWordings

        e = self.recipient
        wording = InviteWordings.of(e)
        self._send_template(
            subject=wording.subject,
            template=wording.template,
            context={
                'subject': wording.subject,
                'org_name': e.organization.name,
                'invite_url': self.invite_url,
                'cta_url': self.invite_url,
                'cta_label': 'See the invite',
                'invite_expires_at': e.invite_expires_at,
                **wording.context,
            },
        )


@dataclass(frozen=True)
class EnrollmentAcceptedEmail(_AcademyEmail):
    def send(self) -> None:
        org = self.recipient.organization
        subject = f"Welcome to {org.name}"
        self._send_template(
            subject=subject,
            template='organizations/email/enrollment_accepted.html',
            context={
                'subject': subject,
                'org_name': org.name,
                'cta_url': self._site_url(),
                'cta_label': f'Open {org.name}',
            },
        )


@dataclass(frozen=True)
class EnrollmentRevokedEmail(_AcademyEmail):
    def send(self) -> None:
        org = self.recipient.organization
        subject = f"Your enrolment in {org.name} has ended"
        self._send_template(
            subject=subject,
            template='organizations/email/enrollment_revoked.html',
            context={
                'subject': subject,
                'org_name': org.name,
                'cta_url': self._site_url(),
                'cta_label': f'Open {self._product.name}',
            },
        )
