"""What a sandbox row claims about its container."""

from __future__ import annotations

from django.db import models

__all__ = ['KEPT_SANDBOX_STATES', 'LIVE_SANDBOX_STATES', 'ON_DISK_SANDBOX_STATES', 'SandboxState']


class SandboxState(models.TextChoices):
    #: The row exists; the container has not been started yet. A row
    #: is written before the container so the container can be named
    #: after it.
    PENDING = 'pending', 'Pending'
    #: Up and answering. The only state a caller may be handed one in.
    READY = 'ready', 'Ready'
    #: Its container removed while nothing used it, its volume kept: the
    #: tree, the work, what was installed. The next operation on the
    #: same ticket or session starts a container on it and carries on.
    #: Holds no container, so no grant is honoured and no reading taken.
    SUSPENDED = 'suspended', 'Suspended'
    #: Suspended, and its volume on its way to the bucket. Not resumed
    #: meanwhile: an operation asking for it starts afresh.
    ARCHIVING = 'archiving', 'Archiving'
    #: Its work in the bucket only, sealed with its own key; its volume
    #: deleted. Resumed by streaming it back into a new volume.
    ARCHIVED = 'archived', 'Archived'
    #: Deliberately taken away, having done its work.
    FINISHED = 'finished', 'Finished'
    #: Never came up. The message says what the runtime said.
    FAILED = 'failed', 'Failed'
    #: The row said `ready` and the container was gone — a node
    #: restarted, something was killed. Distinguished from `finished`
    #: because nobody decided it, and that difference is the only
    #: signal that something is wrong with a host.
    LOST = 'lost', 'Lost'


#: States in which a row still claims a container. What the reconciler
#: checks against the runtime, and what `acquire` may reuse from.
LIVE_SANDBOX_STATES = (SandboxState.PENDING, SandboxState.READY)

#: States in which a row's volume is on its server: what keeps a volume
#: from being swept as an orphan.
ON_DISK_SANDBOX_STATES = (*LIVE_SANDBOX_STATES, SandboxState.SUSPENDED, SandboxState.ARCHIVING)

#: States in which a row still keeps something: a container, a volume of
#: its work, or its archive. What must be discarded when its ticket ends.
KEPT_SANDBOX_STATES = (*ON_DISK_SANDBOX_STATES, SandboxState.ARCHIVED)
