"""Imports name the whole path of what they import, so one reads and searches the same from any file."""

from __future__ import annotations

import re
from pathlib import Path

from django.conf import settings
from django.test import SimpleTestCase

ROOTS = ('apps', 'clients', 'config', 'services', 'studio', 'utils')
_DOTTED = re.compile(r'^\s*from\s+\.', re.M)
_BEYOND_THE_FOLDER = re.compile(r'^\s*from\s+\.\.', re.M)


class FullPathImportTests(SimpleTestCase):
    def test_should_import_by_full_path(self) -> None:
        backend = Path(settings.BASE_DIR)
        found = {
            str(path.relative_to(backend))
            for root in ROOTS
            for path in (backend / root).rglob('*.py')
            # An `__init__.py` may gather its own folder's contents with a single dot.
            if (_BEYOND_THE_FOLDER if path.name == '__init__.py' else _DOTTED).search(path.read_text())
        }

        self.assertEqual(found, set(), 'Import these by full path: `from apps.ai.team_duties import TeamDuties`.')
