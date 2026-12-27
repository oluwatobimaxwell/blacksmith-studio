"""`RunningBox` — the sandbox a chat's or ticket's agent is working in right now, as the network names it."""

from __future__ import annotations

from dataclasses import dataclass
from urllib.parse import urlparse

from apps.sandboxes.models import Sandbox

__all__ = ['RunningBox']


@dataclass(frozen=True)
class RunningBox:
    host: str
    #: The port its sidecar answers on, which is the agent's, never an app's.
    sidecar_port: int

    @classmethod
    def of(cls, *subjects) -> 'RunningBox | None':
        """The box kept for the first of these chats or tickets that has one up, so a chat's own comes before its
        ticket's; None when none is up. A missing subject, or a project, which keeps no box for anyone, is passed."""
        from apps.sandboxes.services.subject import SandboxSubject

        owners = (SandboxSubject.of(subject).owner() for subject in subjects if subject is not None)
        box = next((found for owner in owners if owner and (found := Sandbox.objects.filter(**owner).up().first())), None)
        endpoint = urlparse(box.endpoint) if box is not None else None
        if endpoint is None or not endpoint.hostname:
            return None
        return cls(host=endpoint.hostname, sidecar_port=endpoint.port or 0)
