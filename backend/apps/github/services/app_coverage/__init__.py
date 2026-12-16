"""Our GitHub App's reach: whether it is on someone's account, and
making sure it covers a repository we made there."""

from .account_installation import AccountInstallation
from .errors import AppCoverageError, AppNotInstalled, CoverageUnknown, RepoNotCovered
from .repo_coverage import RepoCoverage

__all__ = [
    'AccountInstallation',
    'AppCoverageError',
    'AppNotInstalled',
    'CoverageUnknown',
    'RepoCoverage',
    'RepoNotCovered',
]
