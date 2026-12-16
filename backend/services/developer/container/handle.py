"""`ContainerHandle` — a container that exists, and how to reach it."""

from __future__ import annotations

from dataclasses import dataclass

__all__ = ['ContainerHandle']


@dataclass(frozen=True)
class ContainerHandle:
    #: The runtime's own identifier. Opaque, and the thing `remove`
    #: is given back.
    id: str
    name: str
    #: The base URL to talk to it on, decided by the engine that made
    #: it — not built from the name here.
    #:
    #: That distinction is the difference between this surviving a
    #: move to Kubernetes and not. On a Docker network a container's
    #: name *is* its hostname, so `http://<name>:<port>` works and it
    #: is tempting to assemble it wherever it is needed. A Pod has no
    #: such name: it is reached by its IP, or through a Service
    #: created alongside it. Only the engine knows which, so only the
    #: engine says.
    endpoint: str = ''
    #: What it is labelled with. Carried back so a container found by
    #: a search can say which job it belongs to, which is the
    #: difference between sweeping strays and killing live work.
    labels: tuple[tuple[str, str], ...] = ()
    #: It runs an older image than its role's current one. Only an engine
    #: that knows the images (the launcher) says so.
    is_outdated: bool = False

    def label(self, name: str) -> str:
        return dict(self.labels).get(name, '')
