"""The project map a scan keeps of the repository it walked."""

from __future__ import annotations

from django.test import SimpleTestCase

from apps.security.services import ProjectMap

PATHS = [
    'README.md', 'docker-compose.yml', '.env.example',
    'backend/manage.py', 'backend/requirements.txt', 'backend/config/settings/base.py', 'backend/Dockerfile',
    'frontend/package.json', 'frontend/package-lock.json', 'frontend/src/main.tsx', 'frontend/src/app.tsx',
    'frontend/node_modules/left-pad/index.js',
    '.github/workflows/ci.yml',
]


class ProjectMapTests(SimpleTestCase):
    def test_should_lay_out_the_top_folders_biggest_first_with_the_root_as_its_own_area(self) -> None:
        project_map = ProjectMap.of(PATHS)

        self.assertEqual([area['path'] for area in project_map['areas']], ['backend', 'frontend', '', '.github'])
        self.assertEqual((project_map['files'], project_map['more_areas']), (12, 0))

    def test_should_mark_packages_before_configuration_and_skip_what_others_wrote(self) -> None:
        areas = {area['path']: area for area in ProjectMap.of(PATHS)['areas']}

        self.assertEqual(areas['backend']['spots'], [
            {'path': 'backend/requirements.txt', 'kind': 'packages'},
            {'path': 'backend/Dockerfile', 'kind': 'config'},
            {'path': 'backend/config/settings/base.py', 'kind': 'config'},
        ])
        self.assertEqual([spot['path'] for spot in areas['']['spots']], ['.env.example', 'docker-compose.yml'])
        self.assertEqual(areas['.github']['spots'], [{'path': '.github/workflows/ci.yml', 'kind': 'config'}])
        self.assertEqual(areas['frontend']['files'], 4)
