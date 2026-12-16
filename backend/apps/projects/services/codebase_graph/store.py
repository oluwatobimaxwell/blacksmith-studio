"""Where a built graph lives between the worker that writes it and the
request that reads it.

On the shared workspace volume, beside the clones rather than inside
one. Inside would put a generated file in the apprentice's own
repository, where it would show up in `git status` and eventually in a
commit, and the first thing they would learn from this feature is that
we litter.

A file rather than a table because the shape is already JSON, the
reader is a volume both sides have mounted, and the row would be a
blob column with a foreign key that adds nothing. It also throws
itself away correctly: the graph is only ever as good as the checkout
beside it, so losing it with the volume is right.
"""

from __future__ import annotations

import json
import logging
import os
import tempfile
from pathlib import Path

from apps.projects.services.codebase_graph.graph import CodebaseGraph

logger = logging.getLogger(__name__)

_WORKSPACE_ROOT = Path(os.environ.get('CODEBASE_WORKSPACE', '/workspace'))

#: Dotted so it sorts away from the clones, which are named by project
#: id and are the only other thing at this level.
_GRAPH_DIR = '.graphs'


class CodebaseGraphStore:
    @classmethod
    def path_for(cls, project_id: str) -> Path:
        return _WORKSPACE_ROOT / _GRAPH_DIR / f'{project_id}.json'

    @classmethod
    def read(cls, project_id: str) -> CodebaseGraph | None:
        """The stored graph, or `None` when there is not one yet.

        A corrupt file reads as absent rather than raising: the answer
        to unreadable JSON is to build it again, which is what the
        caller does when it gets nothing.
        """
        path = cls.path_for(project_id)
        try:
            raw = json.loads(path.read_text(encoding='utf-8'))
        except FileNotFoundError:
            return None
        except (OSError, ValueError):
            logger.warning('codebase graph: unreadable at %s', path)
            return None
        return CodebaseGraph.from_dict(raw)

    @classmethod
    def write(cls, project_id: str, graph: CodebaseGraph) -> Path:
        """Atomically, because the web container reads this file without
        any lock. A half-written graph would read as corrupt, and the
        rename is what makes a reader see either the old one or the new
        one and never a partial."""
        path = cls.path_for(project_id)
        path.parent.mkdir(parents=True, exist_ok=True)

        handle, temp_name = tempfile.mkstemp(
            dir=str(path.parent), prefix=f'{project_id}.', suffix='.tmp',
        )
        try:
            with os.fdopen(handle, 'w', encoding='utf-8') as out:
                json.dump(graph.as_dict(), out)
            os.replace(temp_name, path)
        except BaseException:
            Path(temp_name).unlink(missing_ok=True)
            raise
        return path

    @classmethod
    def discard(cls, project_id: str) -> bool:
        path = cls.path_for(project_id)
        try:
            path.unlink()
        except FileNotFoundError:
            return False
        except OSError:
            logger.warning('codebase graph: could not remove %s', path)
            return False
        return True
