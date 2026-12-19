"""`AppScreenHeaders` — how an outside app's screen files are served: locked down, and cached for good."""

from __future__ import annotations

import mimetypes
from django.http import HttpResponse

from utils.instance import InstanceValues

from apps.studio_apps.models import AppVersion

__all__ = ['AppScreenHeaders']


class AppScreenHeaders:
    """Only Studio may frame a screen, and it reaches nothing but its own origin and the addresses its manifest lists.
    A version's files never change, so browsers and any CDN keep them; a dev install's change in place, so none do."""

    def apply(self, response: HttpResponse, version: AppVersion) -> HttpResponse:
        response['Content-Security-Policy'] = self._policy(version)
        response['Cache-Control'] = (
            'no-store' if version.app.is_in_development else 'public, max-age=31536000, immutable'
        )
        response['X-Content-Type-Options'] = 'nosniff'
        response['Referrer-Policy'] = 'no-referrer'
        return response

    @staticmethod
    def content_type(path: str) -> str:
        return mimetypes.guess_type(path)[0] or 'application/octet-stream'

    @staticmethod
    def _policy(version: AppVersion) -> str:
        connect = ' '.join(f'https://{host}' for host in version.declared.connect)
        return '; '.join(
            [
                "default-src 'self'",
                "style-src 'self' 'unsafe-inline'",
                "img-src 'self' data: blob:",
                "font-src 'self' data:",
                f"connect-src 'self' {connect}".strip(),
                "frame-src 'none'",
                "object-src 'none'",
                "base-uri 'none'",
                "form-action 'none'",
                f'frame-ancestors {InstanceValues.address("TEAM_APP_URL")}',
            ]
        )
