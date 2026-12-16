"""Where a new repository may be created for someone."""

from __future__ import annotations

from apps.github.services.oauth import GithubOAuthService

__all__ = ['RepoOwnerNotAllowedError', 'RepoOwnerService']


class RepoOwnerNotAllowedError(Exception):
    """The named owner is neither their account nor an organisation
    Blacksmith is installed on."""


class RepoOwnerService:
    """Their own account, or an organisation Blacksmith is installed on:
    the same accounts the repository picker offers, since those are the
    only ones the App can act on."""

    def __init__(self, access_token: str, personal_login: str) -> None:
        self._token = access_token
        self._personal = personal_login

    def org_for(self, requested: str) -> str | None:
        """The organisation to create in, or None for their own account."""
        if not requested or requested.lower() == self._personal.lower():
            return None
        for org in GithubOAuthService.fetch_orgs(self._token):
            if org['login'].lower() == requested.lower():
                return org['login']
        raise RepoOwnerNotAllowedError(requested)
