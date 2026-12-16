from __future__ import annotations

from dataclasses import dataclass, field, replace

__all__ = ['BUILD_ONLY', 'PlanContext']

#: Stand-ins for anything secret while building. Build arguments are kept
#: in the image's history, so real secrets never go in.
BUILD_ONLY = 'build-only-not-a-secret'


@dataclass(frozen=True)
class PlanContext:
    """What a recipe needs to know about the environment it plans for."""

    hostname: str
    origin: str
    #: Addon kind → where it answers on the environment's network.
    addons: dict[str, dict]
    #: Purpose → value, from `PreviewSecrets`.
    secrets: dict[str, str]
    #: The project's own variables, by target: `backend`, `frontend`.
    variables: dict[str, dict[str, str]] = field(default_factory=dict)
    #: Which backend variables are sensitive.
    secret_keys: frozenset[str] = frozenset()

    def backend_variables(self) -> dict[str, str]:
        return dict(self.variables.get('backend') or {})

    def frontend_variables(self) -> dict[str, str]:
        return dict(self.variables.get('frontend') or {})

    def for_build(self) -> 'PlanContext':
        """The same context with every secret swapped for a stand-in."""
        backend = {
            key: BUILD_ONLY if key in self.secret_keys else value
            for key, value in self.backend_variables().items()
        }
        return replace(
            self,
            secrets={purpose: BUILD_ONLY for purpose in (*self.secrets, 'postgres', 'app')},
            variables={**self.variables, 'backend': backend},
        )

    @classmethod
    def placeholder(cls) -> 'PlanContext':
        """Enough to ask a recipe which names it sets, without an environment."""
        address = {'host': 'placeholder', 'port': 0}
        return cls(
            hostname='placeholder', origin='https://placeholder',
            addons={'postgres': address, 'redis': address},
            secrets={'postgres': BUILD_ONLY, 'app': BUILD_ONLY},
        )
