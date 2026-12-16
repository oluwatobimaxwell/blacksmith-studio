"""GitHub credential resolution layer.

Public API — call sites should only import from this module:

    from apps.github.credentials import (
        CredentialRegistry, CredentialPurpose,
        RepoCredential, NoCredentialAvailable,
    )

    credential = CredentialRegistry().resolve(
        project=project,
        actor=request.user,
        purpose=CredentialPurpose.USER_ACTION,
    )

That's the whole API. The registry handles picking OAuth vs. App
install, verifying with a preflight, and self-healing on failure —
call sites stay two-liners.

`RepoCredentialProvider` and the concrete providers are re-exported
so tests can compose registries with fake / mocked providers, but
production code should never touch them directly.
"""

from .advice import CredentialAdvice
from .base import RepoCredentialProvider
from .circuit_breaker import CircuitBreakerProvider
from .errors import CredentialUnavailable, NoCredentialAvailable
from .providers import AppInstallProvider, UserOAuthProvider
from .registry import CredentialRegistry
from .types import (
    CredentialPurpose,
    CredentialSource,
    HealthStatus,
    PreflightError,
    PreflightResult,
    RepoCredential,
    ResolutionAttempt,
)

__all__ = [
    # Core call-site API
    'CredentialRegistry',
    'CredentialPurpose',
    'RepoCredential',
    'NoCredentialAvailable',
    # For subclasses / composition (tests, per-org policy registries)
    'RepoCredentialProvider',
    'UserOAuthProvider',
    'AppInstallProvider',
    'CircuitBreakerProvider',
    # Value types / enums used at boundaries
    'CredentialAdvice',
    'CredentialSource',
    'CredentialUnavailable',
    'HealthStatus',
    'PreflightError',
    'PreflightResult',
    'ResolutionAttempt',
]
