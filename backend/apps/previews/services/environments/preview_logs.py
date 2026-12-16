"""What a running preview's app is printing."""

from __future__ import annotations

from apps.projects.models import Project

from apps.previews.services.errors import PreviewHostError, PreviewNotRunning
from apps.previews.services.host import PreviewHostClient
from apps.previews.services.messages import PreviewMessages
from apps.previews.services.environments.preview_environments import PreviewEnvironments
from apps.previews.services.environments.runtime_log_line import RuntimeLogLine

__all__ = ['PreviewLogs']


class PreviewLogs:
    SERVICES = ('api', 'web')
    TAILS = (100, 200, 500, 1000)

    def __init__(self, host: PreviewHostClient | None = None) -> None:
        self._host = host or PreviewHostClient()

    def read(self, project: Project, service: str, *, tail: int = 200) -> list[RuntimeLogLine]:
        environment = PreviewEnvironments.find(project)
        if environment is None or environment.live_release_id is None or service not in self.SERVICES:
            raise PreviewNotRunning()
        tail = tail if tail in self.TAILS else self.TAILS[1]
        try:
            output = self._host.logs(environment.ref, service=service, tail=tail)
        except PreviewHostError as exc:
            if exc.status == 404:
                raise PreviewNotRunning(PreviewMessages.NO_SUCH_SERVICE) from exc
            raise
        return [RuntimeLogLine.parse(line) for line in output.splitlines() if line.strip()]
