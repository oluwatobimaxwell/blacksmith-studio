from __future__ import annotations

from dataclasses import dataclass

from apps.notifications.emails.base import OperationalEmail
from apps.notifications.emails.email_product import EmailProduct

__all__ = ['WorkspaceClosedEmail']


@dataclass(frozen=True)
class WorkspaceClosedEmail(OperationalEmail):
    """A workspace someone belonged to closed because its only owner deleted their account."""

    workspace_name: str = ''
    app_url: str = ''
    template: str = 'notifications/email/workspace_closed.html'

    def site_url(self) -> str:
        return self.app_url

    def subject(self) -> str:
        return f'{self.workspace_name} has closed'

    def context(self, subject: str) -> dict:
        return {
            'subject': subject,
            'workspace_name': self.workspace_name,
            'cta_url': self.site_url(),
            'cta_label': f'Open {EmailProduct.opening(self.app_url).name}',
        }
