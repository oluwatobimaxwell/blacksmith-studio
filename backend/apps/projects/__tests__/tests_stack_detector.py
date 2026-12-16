"""Reading what a checkout is built with off its manifests."""

from __future__ import annotations

import tempfile
from pathlib import Path

from django.test import SimpleTestCase

from apps.projects.services.tech_stack import StackDetector


class StackDetectorTests(SimpleTestCase):
    def setUp(self) -> None:
        self._dir = tempfile.TemporaryDirectory()
        self.addCleanup(self._dir.cleanup)
        self.root = Path(self._dir.name)

    def _write(self, relative: str, text: str) -> None:
        path = self.root / relative
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(text)

    def _names(self) -> list[str]:
        return [tech.name for tech in StackDetector(self.root).detect()]

    def test_should_read_both_halves_of_a_fullstack_repository(self) -> None:
        self._write('backend/requirements.txt', 'Django==5.1\ndjangorestframework>=3\npsycopg[binary]==3.2\n')
        self._write('frontend/package.json', '{"dependencies": {"react": "^19"}, "devDependencies": {"vite": "^6"}}')
        self._write('frontend/tsconfig.json', '{}')

        self.assertEqual(
            self._names(),
            ['TypeScript', 'Python', 'React', 'Django', 'PostgreSQL', 'Vite'],
        )

    def test_should_name_spring_from_its_gradle_plugin(self) -> None:
        self._write('build.gradle', "plugins {\n  id 'org.springframework.boot' version '4.1.1'\n}\n"
                                    "dependencies {\n  runtimeOnly 'org.postgresql:postgresql'\n}\n")

        self.assertEqual(self._names(), ['Java', 'Spring Boot', 'PostgreSQL'])

    def test_should_name_spring_from_a_maven_starter(self) -> None:
        self._write('pom.xml', '<project><dependency><artifactId>spring-boot-starter-web</artifactId></dependency></project>')

        self.assertIn('Spring Boot', self._names())

    def test_should_read_a_pyproject(self) -> None:
        self._write('pyproject.toml', '[project]\ndependencies = ["fastapi>=0.110", "sqlalchemy[asyncio]"]\n')

        self.assertEqual(self._names(), ['Python', 'FastAPI', 'SQLAlchemy'])

    def test_should_say_javascript_without_typescript(self) -> None:
        self._write('package.json', '{"dependencies": {"express": "^5"}}')

        self.assertEqual(self._names(), ['JavaScript', 'Express'])

    def test_should_ignore_installed_packages(self) -> None:
        self._write('package.json', '{"dependencies": {}}')
        self._write('node_modules/next/package.json', '{"dependencies": {"react": "*"}}')

        self.assertNotIn('React', self._names())

    def test_should_survive_a_manifest_mid_edit(self) -> None:
        self._write('package.json', '{"dependencies": {"react": ')
        self._write('Dockerfile', 'FROM node:22')

        self.assertEqual(self._names(), ['JavaScript', 'Docker'])

    def test_should_say_nothing_about_an_empty_repository(self) -> None:
        self.assertEqual(self._names(), [])
