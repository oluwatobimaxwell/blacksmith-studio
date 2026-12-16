"""`CodebaseGraphExtractor` — one checkout in, one graph out.

Walks the clone once, reads each source file's imports, resolves the
ones that point back into the repository, and counts the degrees. No
network, no database, no LLM: it is a file walk and a dictionary, which
is why it can run on the codebase worker beside the clone operations
without competing with anything.

The caps are not tuning. A repository past them produces a picture no
person can read, so the honest behaviour is to stop and say so rather
than to spend two minutes building a hairball.
"""

from __future__ import annotations

import logging
from collections import Counter
from datetime import datetime, timezone
from pathlib import Path

from apps.projects.services.codebase_graph.graph import CodebaseGraph, GraphEdge, GraphNode
from apps.projects.services.codebase_graph.imports import ImportReader
from apps.projects.services.codebase_graph.resolver import ImportResolver
from apps.projects.services.codebase_graph.revision import CheckoutRevision

logger = logging.getLogger(__name__)

#: Past this the graph stops being a map and becomes a texture. The
#: apprentice projects this serves are one to two orders of magnitude
#: under it; the cap is there so an unexpected monorepo fails visibly.
#: Higher than it was because every file counts towards it now, not
#: only the ones with imports in them.
MAX_FILES = 8000

#: A generated bundle or a checked-in minified library is one file with
#: thousands of imports, and it would dominate every degree count in
#: the graph.
MAX_FILE_BYTES = 512 * 1024


class CodebaseGraphExtractor:
    def build(self, *, root: Path) -> CodebaseGraph:
        sources = self._sources(root)
        truncated = len(sources) > MAX_FILES
        sources = sources[:MAX_FILES]

        resolver = ImportResolver(root)
        known = {path.relative_to(root).as_posix() for path in sources}

        edges: set[tuple[str, str]] = set()
        unresolved = 0

        for path in sources:
            # A file nobody can parse is still a node — it is in the
            # folder — it just has no imports to read out of it.
            if not ImportReader.handles(path.suffix):
                continue
            source = self._read(path)
            if source is None:
                continue
            suffix = path.suffix
            language = ImportReader.language_for(suffix)
            importer_rel = path.relative_to(root).as_posix()

            for level, specifier in ImportReader.read(
                source=source, suffix=suffix,
            ):
                target = resolver.resolve(
                    specifier=specifier,
                    level=level,
                    importer=path,
                    language=language,
                )
                if target is None:
                    unresolved += 1
                    continue
                target_rel = target.relative_to(root).as_posix()
                # A file importing itself is a re-export cycle or a
                # resolver artifact; either way it is not an edge.
                if target_rel == importer_rel or target_rel not in known:
                    continue
                edges.add((importer_rel, target_rel))

        return self._assemble(
            root=root,
            sources=sources,
            edges=edges,
            unresolved=unresolved,
            truncated=truncated,
        )

    # -- walking --------------------------------------------------------

    def _sources(self, root: Path) -> list[Path]:
        """Every file in the repository, sorted so two builds of the
        same checkout produce the same graph.

        Every file, not only the ones with imports in them. A folder on
        the map is a folder, and one that showed three of its nine
        files because the other six were markdown and JSON would be
        lying about what is in there — the README is often the first
        thing somebody should open, and it has no imports at all.
        Files nothing can import simply have no edges.

        Which is hidden comes from `CodebaseFileService`, not from a
        second list here. The map and the tree have to agree: a file
        drawn on the map that the reader then refuses to open is a
        dead end somebody clicked on deliberately. That also keeps
        `.git` out, which matters more than taste — its config holds a
        live installation token.

        Sorted rather than left in `os.walk` order because the cap
        above truncates, and an arbitrary truncation would make the
        graph change shape between builds for no reason a reader could
        see.
        """
        from apps.projects.services.codebase_file_service import CodebaseFileService

        hidden = CodebaseFileService.hidden_dirs()
        found: list[Path] = []
        for path in root.rglob('*'):
            if not path.is_file():
                continue
            if any(part in hidden for part in path.relative_to(root).parts):
                continue
            found.append(path)
        return sorted(found)

    @staticmethod
    def _read(path: Path) -> str | None:
        try:
            if path.stat().st_size > MAX_FILE_BYTES:
                return None
            return path.read_text(encoding='utf-8', errors='replace')
        except OSError:
            logger.debug('codebase graph: unreadable file %s', path)
            return None

    # -- assembly -------------------------------------------------------

    def _assemble(
        self,
        *,
        root: Path,
        sources: list[Path],
        edges: set[tuple[str, str]],
        unresolved: int,
        truncated: bool,
    ) -> CodebaseGraph:
        imported_by: Counter[str] = Counter(target for _, target in edges)
        imports: Counter[str] = Counter(source for source, _ in edges)

        nodes = []
        for path in sources:
            rel = path.relative_to(root).as_posix()
            parts = rel.split('/')
            nodes.append(GraphNode(
                path=rel,
                group=parts[0] if len(parts) > 1 else '',
                language=ImportReader.language_for(path.suffix),
                imported_by=imported_by.get(rel, 0),
                imports=imports.get(rel, 0),
            ))

        return CodebaseGraph(
            nodes=nodes,
            edges=[
                GraphEdge(source=source, target=target)
                for source, target in sorted(edges)
            ],
            files_scanned=len(sources),
            truncated=truncated,
            unresolved=unresolved,
            built_at=datetime.now(timezone.utc).isoformat(timespec='seconds'),
            # Read here rather than passed in: the graph is of this
            # checkout at this moment, and a caller supplying the sha
            # is a caller that can supply the wrong one.
            revision=CheckoutRevision.read(root),
        )
