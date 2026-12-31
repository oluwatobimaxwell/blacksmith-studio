"""`AppScreenHeaders` — how an outside app's screen files are served: locked down, and cached for good."""

from __future__ import annotations

import mimetypes

from django.http import HttpResponse

from apps.deployments.services.review_script import ReviewScript
from apps.studio_apps.models import AppVersion
from apps.studio_apps.services.app_hosting import AppHosting
from utils.instance import InstanceValues

__all__ = ['AppScreenHeaders']


class AppScreenHeaders:
    """Only Studio may frame a screen, and it reaches nothing but its own origin and the addresses its manifest lists.
    Its scripts are its own, and Studio's pick script, which Studio offers only to a screen whose app the person can
    edit, so an element on it can be picked to ask the agent about. A version's files never change, so browsers and
    any CDN keep them; a dev install's change in place, so none do."""

    def apply(self, response: HttpResponse, version: AppVersion) -> HttpResponse:
        response['Content-Security-Policy'] = self._policy(version)
        response['Cache-Control'] = (
            'no-store' if version.app.is_in_development else 'public, max-age=31536000, immutable'
        )
        response['X-Content-Type-Options'] = 'nosniff'
        response['Referrer-Policy'] = 'no-referrer'
        return response

    @staticmethod
    def apply_image(response: HttpResponse) -> HttpResponse:
        """How an image whose address changes with it, such as the icon Studio keeps, is served from an app's origin:
        cached for good, loading nothing, and shown in Studio's pages."""
        response['Cache-Control'] = 'public, max-age=31536000, immutable'
        response['Content-Security-Policy'] = "default-src 'none'; sandbox"
        response['X-Content-Type-Options'] = 'nosniff'
        response['Cross-Origin-Resource-Policy'] = 'cross-origin'
        response['Referrer-Policy'] = 'no-referrer'
        return response

    @staticmethod
    def content_type(path: str) -> str:
        return mimetypes.guess_type(path)[0] or 'application/octet-stream'

    @staticmethod
    def _policy(version: AppVersion) -> str:
        connect = ' '.join(f'https://{host}' for host in version.declared.connect)
        studio = InstanceValues.address('TEAM_APP_URL')
        pick_script = ReviewScript.settings()['script']
        # A dev install runs Vite's dev server: its live updates arrive on a websocket to the app's own origin, and the
        # React refresh it adds to the page is an inline script. A published version allows neither.
        scripts = f"'self' {pick_script}"
        if version.app.is_in_development:
            connect = f'{AppHosting.origin_of(version.app).replace("http", "ws", 1)} {connect}'
            scripts = f"{scripts} 'unsafe-inline'"
        return '; '.join(
            [
                "default-src 'self'",
                f'script-src {scripts}',
                "style-src 'self' 'unsafe-inline'",
                "img-src 'self' data: blob:",
                "font-src 'self' data:",
                f"connect-src 'self' {connect}".strip(),
                "frame-src 'none'",
                "object-src 'none'",
                "base-uri 'none'",
                "form-action 'none'",
                f'frame-ancestors {studio}',
            ]
        )
