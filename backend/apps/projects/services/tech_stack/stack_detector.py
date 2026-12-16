"""`StackDetector` — what a checkout is built with, read off its manifests.

Mechanical, like the sandbox build that calls it: no model is asked.
The manifests already say it, in `package.json`, `pyproject.toml`,
`build.gradle` and their kind, and they say it at the root of a single
app or a level or two down in a repository that holds several
(`backend/`, `frontend/`, `apps/web/`).

A dependency counts by its exact name or as the head of a longer one,
so `spring-boot-starter-web` is Spring and `github.com/jackc/pgx/v5` is
Postgres. Only what the catalogue knows is named: a list of every
package in the lockfile is not a stack.
"""

from __future__ import annotations

import os
from pathlib import Path

from apps.projects.services.tech_stack.manifest_reader import ManifestReader
from apps.projects.services.tech_stack.tech import Tech
from apps.projects.services.tech_stack.tech_catalogue import TechCatalogue

#: How far below the root a manifest is looked for.
MAX_DEPTH = 3

#: Folders that hold someone else's code or our own build output.
SKIPPED_DIRS = frozenset({
    '.git', 'node_modules', '.venv', 'venv', 'env', '__pycache__', 'dist', 'build',
    '.next', '.nuxt', 'target', 'vendor', '.gradle', '.idea', '.vscode', 'coverage',
})

DOCKER_FILES = frozenset({'Dockerfile', 'docker-compose.yml', 'docker-compose.yaml', 'compose.yml', 'compose.yaml'})

#: Gradle and Maven share one vocabulary of coordinates.
DEPENDENCY_VOCABULARY = {'gradle': 'jvm', 'maven': 'jvm'}


class StackDetector:
    def __init__(self, root: Path) -> None:
        self._root = root

    def detect(self) -> list[Tech]:
        keys: set[str] = set()
        for path in self._files():
            if path.name in DOCKER_FILES:
                keys.add('docker')
            elif path.name == 'tsconfig.json':
                keys.add('typescript')
            elif ecosystem := ManifestReader.ecosystem(path):
                keys |= self._read(path, ecosystem)
        return TechCatalogue.ordered(self._settle_languages(keys))

    def _files(self):
        if not self._root.is_dir():
            return
        for current, dirs, files in os.walk(self._root):
            depth = len(Path(current).relative_to(self._root).parts)
            dirs[:] = [] if depth >= MAX_DEPTH else [d for d in dirs if d not in SKIPPED_DIRS]
            for name in files:
                yield Path(current) / name

    @staticmethod
    def _read(path: Path, ecosystem: str) -> set[str]:
        keys = {TechCatalogue.MANIFEST_LANGUAGE[ecosystem]} if ecosystem in TechCatalogue.MANIFEST_LANGUAGE else set()
        known = TechCatalogue.DEPENDENCIES.get(DEPENDENCY_VOCABULARY.get(ecosystem, ecosystem), {})
        for dependency in ManifestReader.dependencies(path):
            keys |= {key for name, key in known.items() if StackDetector._names(dependency, name)}
        return keys

    @staticmethod
    def _names(dependency: str, name: str) -> bool:
        return dependency == name or dependency.startswith((f'{name}-', f'{name}/'))

    @staticmethod
    def _settle_languages(keys: set[str]) -> set[str]:
        """TypeScript is JavaScript with types, and a Kotlin build uses
        Gradle's Java tooling: name the one the code is written in."""
        if 'typescript' in keys:
            keys.discard('javascript')
        if 'kotlin' in keys:
            keys.discard('java')
        return keys
