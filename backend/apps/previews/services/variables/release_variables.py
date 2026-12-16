from __future__ import annotations

import hashlib
from collections.abc import Iterable
from dataclasses import dataclass

from apps.previews.models import PreviewVariable

__all__ = ['ReleaseVariables']


@dataclass(frozen=True)
class ReleaseVariables:
    """A project's variables as a release is built with them."""

    #: Plain values by target: `backend`, `frontend`, `compose`. Later ones win a key both set.
    values: dict[str, dict[str, str]]
    #: Which ones are sensitive.
    secret_keys: frozenset[str]

    @classmethod
    def of(cls, variables: Iterable[PreviewVariable]) -> 'ReleaseVariables':
        values: dict[str, dict[str, str]] = {'backend': {}, 'frontend': {}}
        secret: set[str] = set()
        for variable in variables:
            values.setdefault(variable.target, {})[variable.key] = variable.value
            if variable.is_secret:
                secret.add(variable.key)
        return cls(values=values, secret_keys=frozenset(secret))

    @property
    def digest(self) -> str:
        """Changes whenever a variable is added, changed or removed. Empty
        for none, which is what a release from before variables recorded."""
        if not any(self.values.values()):
            return ''
        lines = sorted(
            f'{target}:{key}={value}:{key in self.secret_keys}'
            for target, pairs in self.values.items() for key, value in pairs.items()
        )
        return hashlib.sha256('\n'.join(lines).encode('utf-8')).hexdigest()
