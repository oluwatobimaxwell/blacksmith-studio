from __future__ import annotations

from apps.instance.models import InstanceSettings
from apps.instance.services.setup.setup_progress import SetupProgress
from apps.instance.services.setup.setup_step import SetupStep


class WorkspaceStep:
    """The first workspace's name. It is made when setup finishes."""

    @staticmethod
    def save(name: str) -> None:
        row = InstanceSettings.load()
        row.workspace_name = name
        row.save(update_fields=['workspace_name', 'updated_at'])
        SetupProgress.mark_done(SetupStep.WORKSPACE)
