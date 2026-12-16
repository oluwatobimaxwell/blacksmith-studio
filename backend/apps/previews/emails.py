"""Emails a preview sends its project's owner."""

from __future__ import annotations

from dataclasses import dataclass

from django.core.mail import EmailMultiAlternatives
from django.template.loader import render_to_string

from apps.projects.models import Project

__all__ = ['PreviewDatabaseFullEmail']


@dataclass(frozen=True)
class PreviewDatabaseFullEmail:
    """The preview's database reached its size's limit: deploys stop until
    it is back under."""

    project: Project
    limit_mb: int

    def send(self) -> None:
        from apps.notifications.emails.email_product import EmailProduct
        from apps.notifications.utils.project_urls import ProjectUrls

        from apps.users.services import LeavingAccounts

        user = self.project.user
        # An account set to be deleted gets nothing more.
        if LeavingAccounts.is_leaving(user):
            return
        first = (user.first_name or '').strip() or 'there'
        limit = f'{self.limit_mb // 1024} GB' if self.limit_mb >= 1024 else f'{self.limit_mb} MB'
        cta_url = ProjectUrls(self.project).preview()
        subject = f'The {self.project.name} preview database is full'
        body = (
            f'Hi {first},\n\n'
            f'The {self.project.name} preview database has reached its {limit} limit, so new deploys are '
            'paused. The preview keeps running. Clear some data, or pick a plan with a bigger preview, '
            f'then deploy again.\n\n'
            f'Open the preview: {cta_url}'
        )
        html = render_to_string('notifications/email/preview_database_full.html', {
            'first_name': first,
            'project': self.project.name,
            'limit': limit,
            'cta_url': cta_url,
            'cta_label': 'Open the preview',
        })
        message = EmailMultiAlternatives(
            subject=subject, body=body, from_email=EmailProduct.opening(cta_url).sender, to=[user.email],
        )
        message.attach_alternative(html, 'text/html')
        message.send(fail_silently=False)
