"""`ProjectTechStack` — what a project is built with, for anyone asking.

Read off the checkout by the sandbox build and kept on the snapshot,
because a project list asks for every project at once and none of them
should walk a volume to answer.

Until there is a checkout there is still something true to say for a
project whose starter code we write: the stack its owner chose. It is
what the first commit will be, and it reads better than a blank on a
card that is about to fill in.
"""

from __future__ import annotations

from pathlib import Path

from apps.projects.services.tech_stack.stack_detector import StackDetector
from apps.projects.services.tech_stack.tech_catalogue import TechCatalogue

#: What each half of a starter project is written with.
SCAFFOLD_BACKENDS: dict[str, set[str]] = {
    'django': {'python', 'django', 'postgres'},
    'express': {'typescript', 'express', 'prisma'},
    'fastapi': {'python', 'fastapi', 'sqlalchemy'},
    'spring': {'java', 'spring', 'postgres'},
}
#: The tooling both frontends share, and the framework that differs.
FRONTEND_TOOLING = {'typescript', 'vite', 'tanstack-query'}
SCAFFOLD_FRONTENDS: dict[str, set[str]] = {
    'react': FRONTEND_TOOLING | {'react'},
    'vue': FRONTEND_TOOLING | {'vue'},
}

#: The CLI's own default shape, which a blank answer means.
DEFAULT_PROJECT_TYPE = 'fullstack'


class ProjectTechStack:
    @staticmethod
    def detect(root: Path) -> list[dict]:
        return [tech.as_dict() for tech in StackDetector(root).detect()]

    @classmethod
    def for_project(cls, project) -> list[dict]:
        snapshot = getattr(project, 'codebase_snapshot', None)
        if snapshot is not None and snapshot.tech_stack:
            return snapshot.tech_stack
        return cls._chosen(project)

    @classmethod
    def _chosen(cls, project) -> list[dict]:
        from apps.scaffolds.services import ScaffoldRecords, ScaffoldSpec

        record = ScaffoldRecords.of(project)
        if record is None:
            return []
        project_type = record.project_type or DEFAULT_PROJECT_TYPE
        keys: set[str] = set()
        backend = ScaffoldSpec.backend_for(project_type, record.backend_framework)
        if backend:
            keys |= SCAFFOLD_BACKENDS.get(backend, set())
        frontend = ScaffoldSpec.frontend_for(project_type, record.frontend_framework)
        if frontend:
            keys |= SCAFFOLD_FRONTENDS.get(frontend, set())
        return [tech.as_dict() for tech in TechCatalogue.ordered(keys)]
