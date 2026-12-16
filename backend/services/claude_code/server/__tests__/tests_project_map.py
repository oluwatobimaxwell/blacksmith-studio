"""The project's layout, as every run's prompt opens with it."""
from __future__ import annotations

import subprocess
import tempfile
from pathlib import Path

from django.test import SimpleTestCase

from services.claude_code.server.project_map import ProjectMap


class RenderTests(SimpleTestCase):
    def test_should_count_the_files_each_folder_holds(self) -> None:
        layout = ProjectMap.render(['backend/apps/users/models.py', 'backend/apps/users/views.py', 'backend/manage.py'])

        self.assertIn('backend/ (3)', layout)
        self.assertIn('  apps/ (2)', layout)

    def test_should_name_the_folders_below_the_last_level_on_one_line(self) -> None:
        layout = ProjectMap.render([
            'frontend/src/pages/home/home.tsx', 'frontend/src/pages/intake/intake.tsx', 'frontend/src/pages/intake/hooks/x.ts',
        ])

        self.assertIn('    pages/ (3): home/, intake/', layout)

    def test_should_give_tooling_folders_one_line(self) -> None:
        layout = ProjectMap.render([f'.claude/skills/s{n}/SKILL.md' for n in range(20)] + ['app.py'])

        self.assertIn('.claude/ (20)', layout)
        self.assertNotIn('skills/', layout)
        self.assertIn('Files at the root: app.py', layout)

    def test_should_name_many_subfolders_on_one_line(self) -> None:
        layout = ProjectMap.render([f'backend/apps/app{n:02}/models.py' for n in range(20)])

        self.assertIn('  apps/ (20): app00/, app01/', layout)
        self.assertNotIn('    app00/', layout)


class SectionTests(SimpleTestCase):
    def _repo(self) -> Path:
        tree = Path(tempfile.mkdtemp())
        git = ['git', '-C', str(tree), '-c', 'user.name=t', '-c', 'user.email=t@t']
        subprocess.run([*git, 'init', '-q', '-b', 'main'], check=True)
        (tree / 'api').mkdir()
        (tree / 'api' / 'views.py').write_text('x\n')
        subprocess.run([*git, 'add', '.'], check=True)
        subprocess.run([*git, 'commit', '-q', '-m', 'base'], check=True)
        return tree

    def test_should_map_what_is_committed_not_what_the_run_has_written(self) -> None:
        tree = self._repo()
        (tree / 'scratch').mkdir()
        (tree / 'scratch' / 'new.py').write_text('x\n')

        section = ProjectMap(tree).section()

        self.assertIn("## The project's layout", section)
        self.assertIn('api/ (1)', section)
        self.assertNotIn('scratch/', section)

    def test_should_say_nothing_outside_a_repository(self) -> None:
        self.assertEqual(ProjectMap(Path(tempfile.mkdtemp())).section(), '')
