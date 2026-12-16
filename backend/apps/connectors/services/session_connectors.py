"""`SessionConnectors` — which connectors a chat's open session loaded."""

from __future__ import annotations

from typing import Any, Iterable

__all__ = ['SessionConnectors']


class SessionConnectors:
    """A session loads its connectors once, when it starts; a change to the project's afterwards waits for the next.
    Kept on the session's live run, so the chat shows what its agent can call now."""

    @staticmethod
    def record(subject: Any, connectors: Iterable[Any]) -> None:
        from apps.sprints.services.runs.task_run_service import TaskRunService

        run = TaskRunService.live_run_for(subject)
        if run is None:
            return
        run.connectors = [{'name': connector.name, 'catalogue_key': connector.catalogue_key} for connector in connectors]
        run.save(update_fields=['connectors'])
