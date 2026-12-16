"""`ManifestReader` — what one dependency manifest says it depends on.

Names only, never versions, and nothing is installed or run: the file
is read as text. A manifest that does not parse says nothing rather
than failing the detection around it, because a repository mid-edit is
still a repository with a stack.
"""

from __future__ import annotations

import json
import re
from pathlib import Path

import tomllib

#: The file names a manifest goes by, and the ecosystem each speaks for.
MANIFESTS: dict[str, str] = {
    'package.json': 'npm',
    'requirements.txt': 'python',
    'pyproject.toml': 'python',
    'Pipfile': 'python',
    'build.gradle': 'gradle',
    'build.gradle.kts': 'gradle',
    'pom.xml': 'maven',
    'go.mod': 'go',
    'Cargo.toml': 'cargo',
    'Gemfile': 'ruby',
    'composer.json': 'composer',
    'pubspec.yaml': 'pub',
}

#: A requirement line's package name: everything before a version,
#: extra or marker.
REQUIREMENT_NAME = re.compile(r'^\s*([A-Za-z0-9][A-Za-z0-9._-]*)')
#: `group:artifact` and plugin ids in a Gradle file.
GRADLE_COORDINATE = re.compile(r"""['"]([\w.-]+):([\w.-]+)(?::[^'"]*)?['"]""")
GRADLE_PLUGIN = re.compile(r"""id\s*\(?\s*['"]([\w.-]+)['"]""")
MAVEN_ARTIFACT = re.compile(r'<(?:groupId|artifactId)>\s*([\w.-]+)\s*</')
GO_REQUIRE = re.compile(r'^\s*(?:require\s+)?([\w.-]+\.[\w./-]+)\s+v', re.MULTILINE)
GEM = re.compile(r"""^\s*gem\s+['"]([\w-]+)['"]""", re.MULTILINE)
PUB_DEPENDENCY = re.compile(r'^\s{2}([\w-]+):', re.MULTILINE)


class ManifestReader:
    @staticmethod
    def ecosystem(path: Path) -> str | None:
        if path.suffix == '.csproj':
            return 'dotnet'
        return MANIFESTS.get(path.name)

    @classmethod
    def dependencies(cls, path: Path) -> set[str]:
        try:
            text = path.read_text(encoding='utf-8', errors='replace')
        except OSError:
            return set()
        reader = {
            'package.json': cls._npm,
            'composer.json': cls._composer,
            'requirements.txt': cls._requirements,
            'pyproject.toml': cls._pyproject,
            'Pipfile': cls._pipfile,
            'build.gradle': cls._gradle,
            'build.gradle.kts': cls._gradle,
            'pom.xml': cls._maven,
            'go.mod': cls._go,
            'Gemfile': cls._gemfile,
            'pubspec.yaml': cls._pubspec,
        }.get(path.name)
        if reader is None:
            return set()
        try:
            return {name.lower() for name in reader(text)}
        except (ValueError, TypeError, AttributeError):
            return set()

    @staticmethod
    def _npm(text: str) -> set[str]:
        data = json.loads(text)
        return {
            name
            for section in ('dependencies', 'devDependencies', 'peerDependencies')
            for name in (data.get(section) or {})
        }

    @staticmethod
    def _composer(text: str) -> set[str]:
        data = json.loads(text)
        return set(data.get('require') or {}) | set(data.get('require-dev') or {})

    @staticmethod
    def _requirements(text: str) -> set[str]:
        return {
            match.group(1)
            for line in text.splitlines()
            if not line.lstrip().startswith(('#', '-'))
            and (match := REQUIREMENT_NAME.match(line))
        }

    @classmethod
    def _pyproject(cls, text: str) -> set[str]:
        data = tomllib.loads(text)
        project = data.get('project') or {}
        names = cls._requirements('\n'.join(project.get('dependencies') or []))
        for group in (project.get('optional-dependencies') or {}).values():
            names |= cls._requirements('\n'.join(group))
        poetry = (data.get('tool') or {}).get('poetry') or {}
        names |= set(poetry.get('dependencies') or {})
        return names

    @staticmethod
    def _pipfile(text: str) -> set[str]:
        data = tomllib.loads(text)
        return set(data.get('packages') or {}) | set(data.get('dev-packages') or {})

    @staticmethod
    def _gradle(text: str) -> set[str]:
        names = set(GRADLE_PLUGIN.findall(text))
        for group, artifact in GRADLE_COORDINATE.findall(text):
            names |= {group, artifact}
        return names

    @staticmethod
    def _maven(text: str) -> set[str]:
        return set(MAVEN_ARTIFACT.findall(text))

    @staticmethod
    def _go(text: str) -> set[str]:
        return set(GO_REQUIRE.findall(text))

    @staticmethod
    def _gemfile(text: str) -> set[str]:
        return set(GEM.findall(text))

    @staticmethod
    def _pubspec(text: str) -> set[str]:
        return set(PUB_DEPENDENCY.findall(text))
