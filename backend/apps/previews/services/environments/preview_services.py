"""What a preview runs, service by service, from the host."""

from __future__ import annotations

from apps.projects.models import Project

from apps.previews.enums import PreviewState
from apps.previews.services.errors import PreviewNotRunning
from apps.previews.services.host import PreviewHostClient
from apps.previews.services.environments.preview_environments import PreviewEnvironments
from apps.previews.services.environments.preview_service import PreviewService

__all__ = ['PreviewServices']


class PreviewServices:
    def __init__(self, host: PreviewHostClient | None = None) -> None:
        self._host = host or PreviewHostClient()

    def list(self, project: Project) -> list[PreviewService]:
        environment = PreviewEnvironments.find(project)
        if environment is None or environment.state == PreviewState.IDLE:
            raise PreviewNotRunning()
        return [self._service(raw) for raw in self._host.services(environment.ref)]

    def _service(self, raw: dict) -> PreviewService:
        name = str(raw.get('name') or '')
        return PreviewService(
            name=name,
            label=str(raw.get('label') or name.title()),
            kind=str(raw.get('kind') or 'other'),
            role=str(raw.get('role') or ''),
            image=str(raw.get('image') or ''),
            state=str(raw.get('state') or ''),
            health=str(raw.get('health') or ''),
            started_at=str(raw.get('started_at') or ''),
            restarts=int(raw.get('restarts') or 0),
            cpus=float(raw.get('cpus') or 0),
            memory_mb=int(raw.get('memory_mb') or 0),
            address=str(raw.get('address') or ''),
            paths=[str(one) for one in raw.get('paths') or []],
            env=[str(one) for one in raw.get('env') or []],
        )
