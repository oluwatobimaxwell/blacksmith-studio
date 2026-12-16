"""`LockfileEcosystems` — which package ecosystems a repository uses, read off its files' names."""

from __future__ import annotations

import fnmatch
import posixpath

__all__ = ['LockfileEcosystems']

#: A file's name, as a glob, and the OSV ecosystem its packages are in. Only the databases a repository needs are
#: fetched into its scan, since npm's alone is over 200 MB.
LOCKFILES = (
    ('package-lock.json', 'npm'), ('npm-shrinkwrap.json', 'npm'), ('yarn.lock', 'npm'), ('pnpm-lock.yaml', 'npm'),
    ('bun.lock', 'npm'),
    ('requirements*.txt', 'PyPI'), ('poetry.lock', 'PyPI'), ('Pipfile.lock', 'PyPI'), ('uv.lock', 'PyPI'),
    ('pdm.lock', 'PyPI'), ('pylock.toml', 'PyPI'),
    ('go.mod', 'Go'), ('pom.xml', 'Maven'), ('gradle.lockfile', 'Maven'), ('buildscript-gradle.lockfile', 'Maven'),
    ('Cargo.lock', 'crates.io'), ('Gemfile.lock', 'RubyGems'), ('gems.locked', 'RubyGems'),
    ('composer.lock', 'Packagist'), ('packages.lock.json', 'NuGet'), ('pubspec.lock', 'Pub'),
    ('mix.lock', 'Hex'), ('renv.lock', 'CRAN'),
)
ECOSYSTEMS = tuple(sorted({ecosystem for _, ecosystem in LOCKFILES}))


class LockfileEcosystems:
    @staticmethod
    def of(paths: list[str]) -> list[str]:
        names = {posixpath.basename(path) for path in paths}
        return sorted({ecosystem for pattern, ecosystem in LOCKFILES if any(fnmatch.fnmatchcase(name, pattern) for name in names)})

    @staticmethod
    def is_lockfile(name: str) -> bool:
        return any(fnmatch.fnmatchcase(name, pattern) for pattern, _ in LOCKFILES)
