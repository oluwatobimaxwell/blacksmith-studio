"""Public enums for `apps.sandboxes`.

Three, and they are deliberately not the same shape:

  - `SandboxState` — what a row claims about its container, plus
    `LIVE_SANDBOX_STATES`, the states in which that claim is still
    outstanding and the reconciler has something to check, and
    `ON_DISK_SANDBOX_STATES`, those and a suspended box's kept volume,
    and `KEPT_SANDBOX_STATES`, those and an archived box.
  - `OperationKind` — what a sandbox is leased *for*, plus
    `KEEPS_CONTAINER`, which is the whole of "one sandbox, one
    session" in a single tuple, and `WRITES_TREE`, which decides
    whether the tree is mounted writable.

  - `SandboxImage` — which image a sandbox runs, as a role rather
    than a reference. Where that image lives is a deployment fact and
    is read from the environment.

`OperationKind` lives here rather than on the sandbox because one
container serves an implementation run and the review that follows it.
A container has no kind; a lease does.
"""

from .operation_kind import KEEPS_CONTAINER, WRITES_TREE, OperationKind
from .sandbox_image import SandboxImage
from .sandbox_state import (
    KEPT_SANDBOX_STATES,
    LIVE_SANDBOX_STATES,
    ON_DISK_SANDBOX_STATES,
    SandboxState,
)

__all__ = [
    'KEEPS_CONTAINER',
    'WRITES_TREE',
    'KEPT_SANDBOX_STATES',
    'LIVE_SANDBOX_STATES',
    'ON_DISK_SANDBOX_STATES',
    'OperationKind',
    'SandboxImage',
    'SandboxState',
]
