from __future__ import annotations

from dataclasses import dataclass
from email.utils import formataddr, parseaddr

from django.conf import settings

from apps.notifications.emails.palette import EmailPalette
from apps.notifications.emails.studio_palette import StudioEmailPalette
from apps.organizations.workspace import Workspace
from utils.brand import BrandAssets
from utils.url_path import join_url

__all__ = ['EmailProduct']


@dataclass(frozen=True)
class EmailProduct:
    """The product an email comes from: its name, logo, sender and account pages.

    An email comes from the app it opens. One about a team's workspace opens the team app, so it is Blacksmith Studio's;
    every other is the main app's.
    """

    name: str
    wordmark: str
    app_url: str

    @classmethod
    def opening(cls, url: str) -> EmailProduct:
        """The product whose app `url` opens. An address in neither app is the main app's."""
        team_app = Workspace.team_app_url()
        if team_app and f'{url}/'.startswith(f'{team_app}/'):
            return cls(settings.STUDIO_NAME, settings.STUDIO_WORDMARK, team_app)
        return cls(settings.PRODUCT_NAME, settings.PRODUCT_WORDMARK, Workspace.main_app_url())

    @property
    def sender(self) -> str:
        """Who the email is from: the configured sender, under this product's name where that is the other product's."""
        if self.name == settings.PRODUCT_NAME:
            return settings.DEFAULT_FROM_EMAIL
        return formataddr((self.name, self._address))

    def sender_for(self, name: str) -> str:
        """The configured sender's address, under someone else's name sent by way of this product: "Agreement Desk via
        Blacksmith Studio"."""
        return formataddr((f'{name} via {self.name}', self._address))

    @property
    def _address(self) -> str:
        return parseaddr(settings.DEFAULT_FROM_EMAIL)[1]

    @property
    def palette(self) -> type[EmailPalette]:
        """How its emails look: Studio's as its app, the main app's as forge."""
        return StudioEmailPalette if self.name == settings.STUDIO_NAME else EmailPalette

    @property
    def wordmark_url(self) -> str:
        return BrandAssets().wordmark_url(self.wordmark)

    @property
    def preferences_url(self) -> str:
        return join_url(self.app_url, 'settings', 'notifications')

    @property
    def help_url(self) -> str:
        return join_url(self.app_url, 'help')
