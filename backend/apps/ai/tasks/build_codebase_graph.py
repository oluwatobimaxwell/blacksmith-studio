"""Celery task wrapper for building a project's import graph.

Routed to the dedicated `codebase` queue, for the same two reasons
`remove_codebase` is: the shared `/workspace` volume is only writable
on the codebase-explorer container, and a full walk of a checkout is
the kind of work that queue exists to keep off the default one.

It lives here rather than in `apps.projects` because this is where the
tasks that touch the workspace already are, and a second home for them
would be a second place to look when one does not run.
"""

from __future__ import annotations

import logging

from celery import shared_task

logger = logging.getLogger(__name__)


@shared_task(name='ai.codebase_graph.build', queue='codebase')
def run_codebase_graph_build(project_id: str) -> int:
    """Walk the checkout and write the graph. Returns the node count,
    or 0 when there was no checkout to walk.

    Never raises for a missing clone. The request path queues this the
    first time anybody opens the graph, which is exactly when a
    checkout is most likely to still be cloning, and a retry storm
    against a directory that is about to exist helps nobody.
    """
    from apps.projects.services.codebase_events import CodebaseEvents
    from apps.projects.services.codebase_graph import (
        CodebaseGraphExtractor,
        CodebaseGraphStore,
    )
    from services.developer import ProjectSandboxDev

    # Through `ProjectSandboxDev.ROOT` rather than reading the env var
    # again: its own comment says one definition, because two that
    # drift put two containers on different paths for one checkout.
    root = ProjectSandboxDev.ROOT / project_id
    if not root.is_dir():
        logger.info(
            'codebase graph: no checkout for project=%s', project_id,
        )
        return 0

    graph = CodebaseGraphExtractor().build(root=root)
    CodebaseGraphStore.write(project_id, graph)
    CodebaseEvents.graph_built(project_id)
    logger.info(
        'codebase graph: project=%s nodes=%s edges=%s unresolved=%s',
        project_id, len(graph.nodes), len(graph.edges), graph.unresolved,
    )
    return len(graph.nodes)
