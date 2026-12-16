"""`CodebaseGraphService` — the graph, or what to do instead.

Reads what the worker wrote, and when there is nothing yet asks for it
to be built and says so, rather than building it in the request. A walk
over a checkout on an NFS volume is not work a browser should wait on,
and the web container cannot write the volume anyway.

The refusals are the file reader's, verbatim, through the same
`CodebaseReadError`. A project with no repository connected and a
project whose checkout is still cloning are the two commonest answers
here, they already have copy the page knows how to render, and a second
vocabulary for the same three states would be a second thing to keep in
step.
"""

from __future__ import annotations

import logging
from dataclasses import dataclass
from pathlib import Path

from apps.projects.models import Project
from apps.users.models import CustomUser

from apps.projects.services.codebase_file_service import CodebaseReadError
from apps.projects.services.codebase_graph.graph import CodebaseGraph
from apps.projects.services.codebase_graph.revision import CheckoutRevision
from apps.projects.services.codebase_graph.store import CodebaseGraphStore

logger = logging.getLogger(__name__)


@dataclass(frozen=True)
class GraphResult:
    """A graph, a graph that has been overtaken, or neither yet.

    One field for the client to branch on rather than a status plus a
    separate `stale` flag, which would be two ways to ask one question.

    A stale result still carries its graph. The picture of last week's
    commit, labelled as such, beats an empty pane while a rebuild runs:
    most of it is still true, and nothing is what a repository with no
    files in it looks like.
    """

    BUILDING = 'building'
    READY = 'ready'
    STALE = 'stale'

    status: str
    graph: CodebaseGraph | None = None


class CodebaseGraphService:
    def get(self, *, project: Project, user: CustomUser) -> GraphResult:
        root = self._root(project=project, user=user)

        stored = CodebaseGraphStore.read(str(project.id))
        if stored is None:
            self._ask_for_one(project_id=str(project.id))
            return GraphResult(status=GraphResult.BUILDING)

        if self._overtaken(stored, root):
            # Queued on the way past, so the next viewer gets the
            # current one without anybody pressing anything. Every agent
            # that reads the repository refreshes the checkout, so
            # without this the graph would quietly keep describing
            # whatever commit happened to be out the first time somebody
            # opened the page.
            self._ask_for_one(project_id=str(project.id))
            return GraphResult(status=GraphResult.STALE, graph=stored)

        return GraphResult(status=GraphResult.READY, graph=stored)

    def rebuild(self, *, project: Project, user: CustomUser) -> GraphResult:
        """Build it again whatever the state. What somebody reaches for
        when they do not trust what they are looking at."""
        self._root(project=project, user=user)
        self._ask_for_one(project_id=str(project.id))
        return GraphResult(status=GraphResult.BUILDING)

    @staticmethod
    def _overtaken(graph: CodebaseGraph, root: Path) -> bool:
        """Whether the checkout has moved since the walk.

        Both sides have to know their commit for this to mean anything.
        An empty revision on either side reads as "cannot tell", and
        cannot-tell counts as current: rebuilding on every request
        because no sha was found would be a worse failure than showing
        a graph that is slightly behind.
        """
        current = CheckoutRevision.read(root)
        if not current or not graph.revision:
            return False
        return current != graph.revision

    # -- gates ----------------------------------------------------------

    @staticmethod
    def _root(*, project: Project, user: CustomUser) -> Path:
        """The checkout, or the reason there is not one.

        Called even on the path that does not read from disk: asking
        for a graph of a repository nobody has connected should answer
        with that, not with `building` forever.
        """
        from apps.projects.services.codebase_locator import CodebaseLocator
        from apps.projects.services.codebase_unavailable import CodebaseUnavailable

        resolved = CodebaseLocator.resolve(project)
        if isinstance(resolved, CodebaseUnavailable):
            raise CodebaseReadError(resolved.reason, resolved.message)
        return resolved

    @staticmethod
    def _ask_for_one(*, project_id: str) -> None:
        """Queue the build on the worker that can write the volume.

        Lazy import: the task module pulls in Celery's app, and this
        service is imported by the view layer at startup.
        """
        from apps.ai.tasks.build_codebase_graph import run_codebase_graph_build

        run_codebase_graph_build.delay(project_id)
