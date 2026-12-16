"""`CodebaseEvents`: tells a project's tabs its checkout or its import graph changed, so they read them again."""

from __future__ import annotations

from typing import Any

from apps.realtime_v2.bus import RealtimeBus

__all__ = ['CodebaseEvents']


class CodebaseEvents:
    @staticmethod
    def snapshot_changed(project_id: Any) -> None:
        """Cloning, cloned, failed, cancelled, removed, or brought current after a push."""
        RealtimeBus.codebase.publish(project_id, 'snapshot')

    @staticmethod
    def graph_built(project_id: Any) -> None:
        RealtimeBus.codebase.publish(project_id, 'graph')
