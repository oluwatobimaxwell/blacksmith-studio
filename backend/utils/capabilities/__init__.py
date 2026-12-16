"""Capability layer — policy checks with rich denial reasons.

Public API:

  - `Capability`         — subclass to implement a single policy.
  - `CapabilityResult`   — `{state, reason}` decision the framework
                            returns.
  - `Capabilities`       — request-scoped facade / registry that
                            dispatches by slug.
  - `HasCapability`      — DRF `BasePermission` bridge (subclass to
                            enforce a capability on an endpoint).

Concrete capabilities live under scoped submodules (`org/`,
`plan/`, `project/`); importing this package pulls each concrete
capability's module for registry side effects.
"""

from .base import Capability
from .orchestrator import Capabilities
from .permissions import HasCapability
from .result import CapabilityResult

# Import the scoped submodules for their registration side effects —
# every concrete capability registers itself on import.
from . import org  # noqa: F401
from . import plan  # noqa: F401
from . import project  # noqa: F401

__all__ = [
    'Capabilities',
    'Capability',
    'CapabilityResult',
    'HasCapability',
]
