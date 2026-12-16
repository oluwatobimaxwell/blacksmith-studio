"""`VariableReference` — one `{env.…}` in a variable's value: what it names, by its path."""

from __future__ import annotations

from dataclasses import dataclass
from functools import cached_property

__all__ = ['VariableReference']


@dataclass(frozen=True)
class VariableReference:
    #: As written between the braces: `env.variables.API_KEY`, `env.configs.services.api.port`.
    text: str

    @cached_property
    def parts(self) -> tuple[str, ...]:
        return tuple(self.text.split('.'))

    @property
    def namespace(self) -> str:
        """`variables` or `configs`."""
        return self.parts[1] if len(self.parts) > 1 else ''

    @property
    def variable(self) -> str:
        """The variable an `env.variables.NAME` names."""
        return self.parts[2] if self.namespace == 'variables' and len(self.parts) == 3 else ''

    @property
    def service(self) -> str:
        """The service an `env.configs.services.<service>.<field>` names."""
        return self.parts[3] if self.is_service_config else ''

    @property
    def field(self) -> str:
        """What of the environment, or of its service, it names: `name`, or `port`."""
        return self.parts[-1]

    @property
    def is_environment_config(self) -> bool:
        """`env.configs.<field>`: of the environment itself."""
        return self.namespace == 'configs' and len(self.parts) == 3

    @property
    def is_service_config(self) -> bool:
        return self.namespace == 'configs' and len(self.parts) == 5 and self.parts[2] == 'services'
