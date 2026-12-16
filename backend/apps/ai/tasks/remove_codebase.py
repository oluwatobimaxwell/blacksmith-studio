"""Celery task wrapper for removing a project's on-disk codebase clone.

Routed to the dedicated `codebase` queue (consumed by the
codebase-explorer container) because that's the only place the shared
`/workspace` volume is mounted writable — the web/default workers see
it read-only and can't delete the clone.
"""

from __future__ import annotations

import logging

from celery import shared_task

logger = logging.getLogger(__name__)


@shared_task(name='ai.codebase_remove.run', queue='codebase')
def run_codebase_remove(project_id: str) -> bool:
    """Delete the project's clone from the shared workspace. Idempotent —
    returns False (no-op) when there's nothing to remove."""
    from apps.projects.services.codebase_graph import CodebaseGraphStore
    from services.developer import ProjectSandboxDev

    # By id, not by row: the usual reason to remove a checkout is that
    # the project is gone. `discard` also takes the review worktree,
    # which lives beside the checkout rather than inside it and would
    # otherwise be left registered against a repository that no longer
    # exists.
    removed = ProjectSandboxDev.discard(project_id)
    # The import graph is derived from the checkout and is worthless
    # without it. Left behind it would be served to the next project
    # that happened to reuse the id, and would sit on the volume
    # forever for every one that did not.
    graph_removed = CodebaseGraphStore.discard(project_id)
    logger.info(
        'codebase remove: project=%s removed=%s graph=%s',
        project_id, removed, graph_removed,
    )
    return removed
