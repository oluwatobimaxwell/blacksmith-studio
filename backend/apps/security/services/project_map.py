"""`ProjectMap` — the places in a repository a scan walked, as the Security page draws them."""

from __future__ import annotations

import fnmatch
import posixpath
from collections import defaultdict

from apps.security.services.live_environment import LiveEnvironment
from apps.security.services.lockfile_ecosystems import LockfileEcosystems
from apps.security.services.vendored_paths import VendoredPaths

__all__ = ['ProjectMap']

#: Files that set up how the project builds, runs and ships, matched on their name or on their path.
CONFIG_NAMES = (
    'Dockerfile', 'Dockerfile.*', '*.dockerfile', 'docker-compose*.yml', 'docker-compose*.yaml', 'compose*.yml',
    'compose*.yaml', '.env', '.env.*', '*.env', '.gitlab-ci.yml', 'Jenkinsfile', 'Procfile', '*.tf', '*.tfvars',
    'settings.py', 'nginx*.conf', 'vercel.json', 'netlify.toml', 'fly.toml', 'app.yaml', 'Chart.yaml', 'values*.yaml',
    'firebase.json', 'serverless.yml', 'wrangler.toml',
)
CONFIG_PATHS = ('.github/workflows/*', '*/settings/*.py', '.circleci/*')

#: Package manifests, beside the lockfiles they pin.
MANIFEST_NAMES = ('package.json', 'pyproject.toml', 'Pipfile', 'Gemfile', 'Cargo.toml', 'composer.json', 'build.gradle')

#: The most areas, and spots in each, the map keeps: enough to see the project, few enough to read.
MOST_AREAS = 14
MOST_SPOTS = 8


class ProjectMap:
    """A repository's top folders (its areas, the root's own files as the area with no path), each with its file count
    and the spots worth marking in it: package manifests and lockfiles, and configuration. Biggest areas first; the
    rest are counted, not drawn. Then the environments deployed, each with the services it runs."""

    @classmethod
    def of(cls, paths: list[str], environments: list[LiveEnvironment] = ()) -> dict:
        files: dict[str, int] = defaultdict(int)
        spots: dict[str, list[dict]] = defaultdict(list)
        for path in paths:
            if VendoredPaths.holds(path):
                continue
            area = path.split('/', 1)[0] if '/' in path else ''
            files[area] += 1
            kind = cls._kind(path)
            if kind:
                spots[area].append({'path': path, 'kind': kind})
        areas = sorted(files, key=lambda area: (-files[area], area))
        return {
            'files': sum(files.values()),
            'areas': [{'path': area, 'files': files[area], 'spots': cls._chosen(spots[area])} for area in areas[:MOST_AREAS]],
            'more_areas': max(len(areas) - MOST_AREAS, 0),
            'environments': [environment.as_map() for environment in environments],
        }

    @staticmethod
    def _kind(path: str) -> str | None:
        name = posixpath.basename(path)
        if LockfileEcosystems.is_lockfile(name) or name in MANIFEST_NAMES:
            return 'packages'
        if any(fnmatch.fnmatchcase(name, pattern) for pattern in CONFIG_NAMES) or any(fnmatch.fnmatchcase(path, pattern) for pattern in CONFIG_PATHS):
            return 'config'
        return None

    @staticmethod
    def _chosen(spots: list[dict]) -> list[dict]:
        """Packages before configuration, the shallowest first: the ones that speak for the area."""
        return sorted(spots, key=lambda spot: (spot['kind'] != 'packages', spot['path'].count('/'), spot['path']))[:MOST_SPOTS]
