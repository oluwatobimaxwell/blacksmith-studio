"""`OneOffBox` — a container of its own for one job, gone when the job is: its row, its lease and its teardown."""

from __future__ import annotations

import logging
import secrets
from dataclasses import replace
from typing import Any, ClassVar, Self

from django.utils import timezone

__all__ = ['OneOffBox']

logger = logging.getLogger(__name__)


class OneOffBox:
    """A container of `IMAGE` for one job, leased as `KIND` so the reconciler never takes it away to make room while it
    works. Its row is `project`'s, so the node's room is counted as for any sandbox. Every command is ours.

    Used as a context manager, so the container and its row are taken away whatever happens. A kind says what to raise
    when no machine is free (`_busy`), when it could not start (`_not_started`) and when a step fails (`_failed`)."""

    IMAGE: ClassVar[Any]
    KIND: ClassVar[str]
    CPUS: ClassVar[float] = 1.0
    MEMORY_MB: ClassVar[int] = 2048

    def __init__(self, project: Any) -> None:
        self._project = project
        self._record = None
        self._operation = None
        self._handle = None
        self._engine = None

    def __enter__(self) -> Self:
        from apps.sandboxes.enums import SandboxState
        from apps.sandboxes.models import Sandbox, SandboxOperation
        from apps.sandboxes.services.sandbox_service import SandboxService
        from services.developer.container import AgentSandbox, ContainerEngine, ContainerError, NotYet
        from services.developer.container.ref import ROLE_LABEL

        self._record = Sandbox.objects.create(project=self._project, state=SandboxState.PENDING, image=self.IMAGE)
        self._operation = SandboxOperation.objects.create(sandbox=self._record, kind=self.KIND)
        ref = SandboxService.ref_for(self._record)
        spec = replace(
            AgentSandbox.default_spec(),
            image=self.IMAGE.reference,
            name=ref.container_name,
            labels=(*ref.labels, (ROLE_LABEL, self.IMAGE.value)),
            cpus=self.CPUS,
            memory_mb=self.MEMORY_MB,
            # The launcher starts nothing without one. Nothing in the box answers to it, so it is never kept.
            sidecar_token=secrets.token_urlsafe(32),
        )
        self._engine = ContainerEngine.default()
        try:
            self._handle = self._engine.create(spec)
        except NotYet as exc:
            # Nothing ran: the row and its lease go, rather than a failed sandbox for every time it asked.
            self._record.delete()
            raise self._busy() from exc
        except ContainerError as exc:
            self._end(SandboxState.FAILED)
            raise self._not_started() from exc
        self._record.container_id, self._record.endpoint = self._handle.id, self._handle.endpoint
        self._record.state, self._record.ready_at = SandboxState.READY, timezone.now()
        self._record.save(update_fields=['container_id', 'endpoint', 'state', 'ready_at', 'updated_at'])
        self._started()
        return self

    def __exit__(self, *exc_info: object) -> None:
        from apps.sandboxes.enums import SandboxState

        self._stopping()
        if self._handle is not None:
            self._engine.remove(self._handle)
        self._end(SandboxState.FAILED if exc_info[0] else SandboxState.FINISHED)

    def _started(self) -> None:
        """What a kind sets up once its container runs."""

    def _stopping(self) -> None:
        """What a kind takes down before its container goes."""

    def _busy(self) -> Exception:
        raise NotImplementedError

    def _not_started(self) -> Exception:
        raise NotImplementedError

    def _failed(self, failure: str) -> Exception:
        raise NotImplementedError

    def _run(self, argv: list[str], failure: str) -> str:
        code, output = self._engine.run_in(self._handle, argv)
        if code != 0:
            logger.warning('%s: %s exited %s: %s', type(self).__name__, argv[:3], code, output[-500:])
            raise self._failed(failure)
        return output

    def _end(self, state: str) -> None:
        self._operation.ended_at = timezone.now()
        self._operation.save(update_fields=['ended_at', 'updated_at'])
        self._record.state, self._record.ended_at = state, timezone.now()
        self._record.save(update_fields=['state', 'ended_at', 'updated_at'])
