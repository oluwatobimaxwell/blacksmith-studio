"""`AccountInstallation` — whether our App is installed on a person's
own GitHub account, asked of GitHub as the App."""

from __future__ import annotations

import logging
from dataclasses import dataclass

from clients.github import GithubClient, GithubClientError, GithubInstallation

logger = logging.getLogger(__name__)


@dataclass(frozen=True)
class AccountInstallation:
    #: Their GitHub login, or '' when GitHub is not connected.
    login: str
    installation: GithubInstallation | None
    #: False when GitHub could not be asked, so `installation` being
    #: empty means nothing either way.
    is_known: bool

    @property
    def is_installed(self) -> bool:
        return self.installation is not None

    @classmethod
    def of(cls, user) -> 'AccountInstallation':
        from apps.github.services.live_connection import LiveConnection

        connection = LiveConnection.of(user)
        login = connection.github_username if connection else ''
        if not login:
            return cls(login='', installation=None, is_known=True)
        try:
            installation = GithubClient.as_app().get_user_installation(login)
        except GithubClientError as exc:
            logger.warning('app coverage: could not ask GitHub about %s — %s', login, exc.message[:200])
            return cls(login=login, installation=None, is_known=False)
        return cls(login=login, installation=installation, is_known=True)
