"""`OperationalEmail` — mail to the people who run the platform.

The rest of this app is built around one recipient with an inbox: a
receipt row, a preference to consult, two channels to fan out to. That
shape is how we write to an apprentice, and all of it is wrong for
telling whoever is on duty that something needs attention. There is no
inbox to grow, nothing to mute, and the audience is a list that
changes when somebody is granted or loses a seat.

So this is the second, much smaller path — same brand chrome, same
templates directory, no receipt — and it lives here rather than in the
app that raised the alert, so every email the product sends is still
in one place.

Recipients ride in `bcc`. A list of operators is not a thread, and one
of them replying to all is not a review.
"""

from __future__ import annotations

from abc import ABC, abstractmethod
from dataclasses import dataclass, field

from django.conf import settings
from django.core.mail import EmailMultiAlternatives
from django.template.loader import render_to_string

from apps.notifications.emails.email_product import EmailProduct
from utils.email_text import EmailText


@dataclass(frozen=True)
class OperationalEmail(ABC):
    recipients: list[str] = field(default_factory=list)

    #: Where a reply goes, when it should reach someone other than us.
    reply_to: list[str] = field(default_factory=list)

    #: Template path, relative to the templates directory. Extends
    #: `notifications/email/base.html` like everything else here.
    template: str = ''

    def send(self) -> None:
        """Render and ship it. Silent with nobody to tell: a
        deployment with no operators configured is a problem to fix,
        not a reason to raise inside whatever triggered this."""
        if not self.recipients:
            return
        subject = self.subject()
        html = render_to_string(self.template, self.context(subject))
        message = EmailMultiAlternatives(
            subject=subject,
            body=EmailText.from_html(html),
            from_email=EmailProduct.opening(self.site_url()).sender,
            bcc=list(self.recipients),
            reply_to=list(self.reply_to) or None,
        )
        message.attach_alternative(html, 'text/html')
        message.send(fail_silently=False)

    @abstractmethod
    def subject(self) -> str:
        """The subject line. Written to be readable in a list of
        forty, because that is where it will be read."""

    @abstractmethod
    def context(self, subject: str) -> dict:
        """Everything the template renders from."""

    def site_url(self) -> str:
        """The app it comes from."""
        from apps.organizations.workspace import Workspace

        return Workspace.main_app_url()

    @staticmethod
    def console_url(path: str = '') -> str:
        """A link into the platform console.

        Empty when no console base is configured, which the base
        template reads as "no call to action" — better than a button
        that goes nowhere.
        """
        base = (getattr(settings, 'ADMIN_APP_URL', '') or '').rstrip('/')
        if not base:
            return ''
        return f'{base}/{path.lstrip("/")}' if path else base
