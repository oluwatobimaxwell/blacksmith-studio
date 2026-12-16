from __future__ import annotations

from dataclasses import dataclass

from clients.github import GithubClient

__all__ = ['RepoAvailability', 'RepoAvailabilityService']


@dataclass(frozen=True)
class RepoAvailability:
    name: str
    is_available: bool
    suggestion: str


class RepoAvailabilityService:
    """Whether a new repository name is free on the caller's account,
    and the nearest free variant when it is not. GitHub only says so
    on create, by which point the form has already been sent."""

    MAX_VARIANTS = 5

    def __init__(self, access_token: str, owner: str) -> None:
        self._client = GithubClient(access_token)
        self._owner = owner

    def check(self, name: str) -> RepoAvailability:
        if self._is_free(name):
            return RepoAvailability(name=name, is_available=True, suggestion='')
        return RepoAvailability(
            name=name, is_available=False, suggestion=self._free_variant(name),
        )

    def _free_variant(self, name: str) -> str:
        for number in range(2, 2 + self.MAX_VARIANTS):
            candidate = f'{name}-{number}'
            if self._is_free(candidate):
                return candidate
        return ''

    def _is_free(self, name: str) -> bool:
        return not self._client.repo_exists(f'{self._owner}/{name}')
