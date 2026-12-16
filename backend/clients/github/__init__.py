"""GitHub SDK wrapper used by Blacksmith services.

Services should `from clients.github import GithubClient` and call
typed methods on it — never `requests.*` or githubkit directly.
"""

from .client import GithubClient
from .dtos import (
    CreatedBranch,
    GithubBranchInfo,
    GithubInstallation,
    GithubInstallationToken,
    GithubAnnotation,
    GithubCheck,
    GithubCheckReport,
    GithubContentEntry,
    GithubContents,
    GithubJobFailure,
    GithubPullRequest,
    GithubPullRequestFile,
    GithubRepo,
    GithubUser,
)
from .errors import (
    GithubAuthError,
    GithubBranchExistsError,
    GithubRepoNameTakenError,
    GithubClientError,
    GithubEmptyRepoError,
    GithubForbiddenError,
    GithubNotFoundError,
    GithubValidationError,
)

__all__ = [
    'GithubClient',
    'CreatedBranch',
    'GithubBranchInfo',
    'GithubInstallation',
    'GithubInstallationToken',
    'GithubAnnotation',
    'GithubCheck',
    'GithubCheckReport',
    'GithubContentEntry',
    'GithubContents',
    'GithubJobFailure',
    'GithubPullRequest',
    'GithubPullRequestFile',
    'GithubRepo',
    'GithubUser',
    'GithubAuthError',
    'GithubBranchExistsError',
    'GithubRepoNameTakenError',
    'GithubClientError',
    'GithubEmptyRepoError',
    'GithubForbiddenError',
    'GithubNotFoundError',
    'GithubValidationError',
]
