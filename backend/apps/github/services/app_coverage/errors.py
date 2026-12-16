"""Why the App could not be made to cover a repository, each said so
the person who can fix it knows what to do."""

from __future__ import annotations


class AppCoverageError(Exception):
    """The App does not cover the repository, and we could not make it."""


class AppNotInstalled(AppCoverageError):
    """The App is not installed on the account that owns the repository."""


class RepoNotCovered(AppCoverageError):
    """Installed, but GitHub would not add this repository to it."""


class CoverageUnknown(AppCoverageError):
    """GitHub could not be asked: the App is not configured here, or the
    call failed. Worth trying again; says nothing about the account."""
