"""`SandboxRef` — which container, and what it is labelled with.

A sandbox is identified by a row in the database, and this is that
row's identity as far as the container runtime is concerned: a name
derived from it, and the labels that make it findable again.

It carries an id and no notion of *what the container is for*. It used
to carry a kind as well, back when a container belonged to exactly one
operation. It does not: an implementation run and the review that
follows share one, so which operation is using it at a given moment
belongs on the lease rather than on the container.

Deriving the name rather than accepting one is what makes a second
container for the same row impossible to create by accident, and what
lets `AgentSandbox.over` clear a stray from a previous attempt instead
of colliding with it.

`extra` is whatever the caller wants readable from `docker ps` — a
project id, a ticket code. Opaque strings. This package does not learn
what they mean.
"""

from __future__ import annotations

import re
from dataclasses import dataclass

__all__ = ['SandboxRef']

#: Marks a container as ours at all, whatever row it belongs to.
OWNER_LABEL = 'blacksmith.sandbox'
OWNER_VALUE = 'agent-run'

#: Which row. What the reconciler matches a container back to.
ID_LABEL = 'blacksmith.sandbox.id'

#: Which kind of container, in the launcher's vocabulary (`agent`, `scanner`): it starts the image that role means.
#: Absent means the agent.
ROLE_LABEL = 'blacksmith.sandbox.role'

#: Docker names admit `[a-zA-Z0-9][a-zA-Z0-9_.-]*`. A row id is a UUID
#: and would pass untouched — but the one that is not would be
#: unfixable at three in the morning.
_UNSAFE = re.compile(r'[^a-zA-Z0-9_.-]+')


@dataclass(frozen=True)
class SandboxRef:
    id: str
    #: Context for whoever is reading `docker ps`, not for this code.
    extra: tuple[tuple[str, str], ...] = ()

    @property
    def container_name(self) -> str:
        return f'bsx-{self.safe(self.id)}'[:63]

    @property
    def disk_name(self) -> str:
        """The volume holding this row's work, which outlives its
        container: removing the container suspends the box, and only
        discarding it deletes this."""
        return f'{self.container_name[:58]}-work'

    @property
    def labels(self) -> tuple[tuple[str, str], ...]:
        return (
            (OWNER_LABEL, OWNER_VALUE),
            (ID_LABEL, self.id),
            *self.extra,
        )

    @staticmethod
    def safe(value: str) -> str:
        return _UNSAFE.sub('-', value.strip()).strip('-') or 'sandbox'
