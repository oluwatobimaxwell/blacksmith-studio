"""`GithubSignInCallback`: where GitHub sends someone back after they grant
access. Our deployments name it in `GITHUB_REDIRECT_URI`; a self-hosted
instance's is its own web app's, the one its App was made with."""

from __future__ import annotations

from django.conf import settings

from utils.instance import Instance, InstanceValues

PATH = '/auth/github/callback'


class GithubSignInCallback:
    @staticmethod
    def url() -> str:
        if Instance.is_self_hosted():
            return f"{InstanceValues.address('TEAM_APP_URL')}{PATH}"
        return getattr(settings, 'GITHUB_REDIRECT_URI', '') or ''

    @classmethod
    def allowed(cls) -> list[str]:
        """Every callback a sign-in may ask for: the default, and the extra ones our deployments list."""
        default = cls.url()
        extra = [] if Instance.is_self_hosted() else list(getattr(settings, 'GITHUB_REDIRECT_URIS', []) or [])
        return [default, *[uri for uri in extra if uri != default]] if default else extra
