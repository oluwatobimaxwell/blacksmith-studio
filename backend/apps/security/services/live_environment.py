"""`LiveEnvironment` — one deployed environment as the security center checks it."""

from __future__ import annotations

from dataclasses import dataclass, field

__all__ = ['LiveEnvironment']


@dataclass(frozen=True)
class LiveEnvironment:
    #: How the page names it: `Production`, `Staging`, or a feature environment's branch.
    name: str
    kind: str
    #: Each container it runs, with the server it runs on, as the servers last reported them.
    containers: tuple[tuple[str, dict], ...] = ()
    #: Its variables' keys, by whether they are marked secret: never their values.
    plain_keys: frozenset[str] = field(default_factory=frozenset)

    def as_map(self) -> dict:
        """Its place on the project map: its name, kind and the services it runs."""
        services = sorted({container.get('service') or '' for _, container in self.containers} - {''})
        return {'name': self.name, 'kind': self.kind, 'services': services}
