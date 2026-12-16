"""What a codebase graph is, once the walking is done.

Files are nodes, imports between them are edges, and everything that
leaves the repository is dropped. A graph including `django` and
`react` would be a picture of the ecosystem with the apprentice's own
work as a rim around the edge, which is the opposite of the question
being asked.

`imported_by` is the number that earns this its place on the page. The
file the most other files import is the spine of the project, and it
is where somebody who has never seen the repository should start
reading. A force graph is how that answer gets shown, not the point of
it.
"""

from __future__ import annotations

from dataclasses import dataclass, field


@dataclass(frozen=True)
class GraphNode:
    #: Repository-relative, forward slashes, no leading slash. The same
    #: spelling the file reader takes, so a click can open it.
    path: str
    #: Top-level directory, or `''` at the root. Grouping, not truth:
    #: it is what a colour is keyed on and what a legend can list.
    group: str
    language: str
    #: How many files in this repository import this one. The whole
    #: reason the graph is worth drawing.
    imported_by: int = 0
    #: How many files this one imports. High on the composition roots
    #: — settings, an app shell, a barrel.
    imports: int = 0


@dataclass(frozen=True)
class GraphEdge:
    source: str
    target: str


@dataclass
class CodebaseGraph:
    nodes: list[GraphNode] = field(default_factory=list)
    edges: list[GraphEdge] = field(default_factory=list)
    #: Files walked before any cap applied, so the page can say the
    #: picture is partial rather than quietly showing a subset.
    files_scanned: int = 0
    truncated: bool = False
    #: Imports that resolved to nothing in this repository, kept as a
    #: count rather than a list. Zero would mean the resolver is
    #: perfect, which it is not, and a number nobody can see is a
    #: number nobody can act on.
    unresolved: int = 0
    built_at: str = ''
    #: The commit the walk was done against. What makes staleness
    #: detectable: a graph whose revision no longer matches the
    #: checkout is a picture of a repository that has moved on.
    revision: str = ''

    def as_dict(self) -> dict:
        return {
            'nodes': [
                {
                    'path': n.path,
                    'group': n.group,
                    'language': n.language,
                    'imported_by': n.imported_by,
                    'imports': n.imports,
                }
                for n in self.nodes
            ],
            'edges': [
                {'source': e.source, 'target': e.target} for e in self.edges
            ],
            'files_scanned': self.files_scanned,
            'truncated': self.truncated,
            'unresolved': self.unresolved,
            'built_at': self.built_at,
            'revision': self.revision,
        }

    @classmethod
    def from_dict(cls, raw: dict) -> 'CodebaseGraph':
        return cls(
            nodes=[
                GraphNode(
                    path=n['path'],
                    group=n.get('group', ''),
                    language=n.get('language', ''),
                    imported_by=n.get('imported_by', 0),
                    imports=n.get('imports', 0),
                )
                for n in raw.get('nodes', [])
            ],
            edges=[
                GraphEdge(source=e['source'], target=e['target'])
                for e in raw.get('edges', [])
            ],
            files_scanned=raw.get('files_scanned', 0),
            truncated=raw.get('truncated', False),
            unresolved=raw.get('unresolved', 0),
            built_at=raw.get('built_at', ''),
            revision=raw.get('revision', ''),
        )
