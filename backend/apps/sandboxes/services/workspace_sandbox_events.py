"""`WorkspaceSandboxEvents`: tells a workspace one of its sandboxes changed, so the lists of them, in its settings and
in a project's drawer, read again without asking every few seconds."""

from __future__ import annotations

import logging

from apps.projects.models import Project
from apps.sandboxes.models import Sandbox

__all__ = ['WorkspaceSandboxEvents']

logger = logging.getLogger(__name__)


class WorkspaceSandboxEvents:
    @staticmethod
    def changed(record: Sandbox) -> None:
        """Never raises: the record is what counts."""
        from apps.realtime_v2 import RealtimeBus

        try:
            organization_id = (
                record.project.organization_id
                if Sandbox.project.is_cached(record)
                else Project.objects.values_list('organization_id', flat=True).get(pk=record.project_id)
            )
            RealtimeBus.workspace_sandboxes.publish(organization_id, 'sandboxes_changed')
        except Exception:
            logger.warning('sandbox: could not tell the workspace of %s', record.pk, exc_info=True)
