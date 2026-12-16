"""`SandboxImage` — which image a sandbox runs.

A role, not a reference. Which image a sandbox needs is a decision
this code makes and should be able to enumerate; *where that image
lives* is a deployment fact — a registry, and a tag that changes every
release — which is why one is an enum member and the other is read
from the environment.

One member today. It is an enum rather than a constant because a
second is already in view: a live preview runs a user's own project
rather than the agent, and every other thing about a container stays
the same. Naming the role now is what keeps that a new member instead
of a new string appearing somewhere.
"""

from __future__ import annotations

import os

from django.db import models

__all__ = ['SandboxImage']

#: Where each role's image reference is read from, and what to fall
#: back to. The fallback is the image name a local compose build
#: produces, so a developer who has set nothing still gets a working
#: sandbox.
_REFERENCES = {
    'agent': ('AGENT_SANDBOX_IMAGE', 'blacksmith-experience-claude-code'),
    'scanner': ('SECURITY_SCANNER_IMAGE', 'blacksmith-experience-security-scanner'),
}


class SandboxImage(models.TextChoices):
    AGENT = 'agent', 'Claude Code agent'
    #: The security scanner: a project's packages and secrets, scanned (`apps.security`).
    SCANNER = 'scanner', 'Security scanner'

    @property
    def reference(self) -> str:
        """What to pull, resolved at the moment a container starts.

        Deliberately not stored on the row. A tag moves with every
        deploy, and a reference written months ago would describe an
        image that may no longer exist — the role is the durable fact
        and this is the volatile one.
        """
        variable, fallback = _REFERENCES[self.value]
        return os.environ.get(variable, '').strip() or fallback
