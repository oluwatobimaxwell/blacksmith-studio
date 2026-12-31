"""`AppEmailMessage` — an email an app in Studio sent to an address: its words in Studio's template, from Studio."""

from __future__ import annotations

from dataclasses import dataclass
from typing import ClassVar

from django.core.mail import EmailMultiAlternatives
from django.template.loader import render_to_string

from apps.notifications.emails.email_product import EmailProduct
from apps.organizations.workspace import Workspace
from utils.email_text import EmailText

__all__ = ['AppEmailMessage']


@dataclass(frozen=True)
class AppEmailMessage:
    """Its reader may have no account anywhere, so it says who sent it (the app, for its workspace, by way of Studio)
    and how to stop it, in the email and in the headers mail apps read for their own Unsubscribe button. The app's
    text is text: escaped, its lines kept. To one address and with headers of its own, so not an `OperationalEmail`,
    which writes to a list in `bcc`."""

    TEMPLATE: ClassVar[str] = 'notifications/email/app_email.html'

    to: str
    app_name: str
    workspace_name: str
    subject: str
    text: str
    action_label: str
    action_url: str
    unsubscribe_url: str

    def send(self) -> None:
        site_url = Workspace.team_app_url()
        html = render_to_string(self.TEMPLATE, {
            'site_url': site_url,
            'subject': self.subject,
            'app_name': self.app_name,
            'workspace_name': self.workspace_name,
            'text': self.text,
            'cta_url': self.action_url,
            'cta_label': self.action_label,
            'unsubscribe_url': self.unsubscribe_url,
        })
        message = EmailMultiAlternatives(
            subject=self.subject,
            body=EmailText.from_html(html),
            from_email=EmailProduct.opening(site_url).sender_for(self.app_name),
            to=[self.to],
            headers={
                'List-Unsubscribe': f'<{self.unsubscribe_url}>',
                'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click',
            },
        )
        message.attach_alternative(html, 'text/html')
        message.send(fail_silently=False)
