"""`VariableResolution` — an environment's variables as its deploy writes them: each `{env.variables.NAME}` and
`{env.configs…}` in a value swapped for what it names, so its server is handed plain values."""

from __future__ import annotations

from apps.previews.services import VariableReference, VariableReferenceSyntax
from utils.spoken_list import spoken_list

from apps.deployments.errors import DeployRefused
from apps.deployments.services.environment_configs import EnvironmentConfigs
from apps.deployments.services.resolved_variable import ResolvedVariable

__all__ = ['VariableResolution']


class VariableResolution:
    """A variable refers to any other of the same environment, whichever layer set it. Refused in a sentence: one it
    names that is not set, and a loop. A secret's value stays masked wherever it is used, as the log masks its text,
    and is never shown resolved."""

    def __init__(self, values: dict[str, str], configs: EnvironmentConfigs, secret_keys: frozenset[str] = frozenset()) -> None:
        self._values = values
        self._configs = configs
        self._secret_keys = secret_keys
        self._resolved: dict[str, str] = {}
        #: The variables each resolved one used, itself among them, to know which use a secret.
        self._used: dict[str, frozenset[str]] = {}

    def resolve(self) -> dict[str, str]:
        """Every value, for a deploy: the first that cannot be resolved refuses it."""
        return {key: self._value_of(key, ()) for key in self._values}

    def problem(self, key: str) -> str:
        """Why `key` cannot be resolved, in a sentence; '' when it can."""
        try:
            self._value_of(key, ())
        except DeployRefused as refused:
            return str(refused)
        return ''

    def resolve_each(self) -> list[ResolvedVariable]:
        """Each value with a reference on its own, for a page to show: what it resolves to, hidden for a secret or one
        that uses a secret, or why it cannot be."""
        shown = []
        for key, value in self._values.items():
            if not VariableReferenceSyntax.has_references(value):
                continue
            try:
                resolved = self._value_of(key, ())
            except DeployRefused as refused:
                shown.append(ResolvedVariable(key=key, problem=str(refused)))
                continue
            is_hidden = bool(self._used[key] & self._secret_keys)
            shown.append(ResolvedVariable(key=key, value='' if is_hidden else resolved, is_hidden=is_hidden))
        return shown

    def _value_of(self, key: str, trail: tuple[str, ...]) -> str:
        if key in self._resolved:
            return self._resolved[key]
        if key in trail:
            loop = [*trail[trail.index(key):], key]
            raise DeployRefused(f'{spoken_list(loop[:-1])} refer to each other in a loop: {" → ".join(loop)}.')
        used = {key}
        resolved = VariableReferenceSyntax.substitute(self._values[key], lambda reference: self._lookup(reference, (*trail, key), used))
        self._resolved[key] = resolved
        self._used[key] = frozenset(used)
        return resolved

    def _lookup(self, reference: VariableReference, trail: tuple[str, ...], used: set[str]) -> str:
        if reference.namespace == 'configs':
            return self._configs.value(reference)
        if reference.variable not in self._values:
            raise DeployRefused(f'{trail[-1]} refers to {reference.variable}, which this environment does not set.')
        value = self._value_of(reference.variable, trail)
        used.update(self._used[reference.variable])
        return value
