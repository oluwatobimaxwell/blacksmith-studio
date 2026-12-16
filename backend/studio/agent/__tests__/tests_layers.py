"""The studio agent's layers point one way: its tool base imports no app code, and no app imports the studio except
where its agent or its tools are put to use."""

from __future__ import annotations

import re
import sys
from pathlib import Path

from django.conf import settings
from django.test import SimpleTestCase

BACKEND = Path(settings.BASE_DIR)
_IMPORT = re.compile(r'^\s*(?:from|import)\s+([\w.]+)', re.M)
#: What the tool base may import besides the standard library and itself.
_BASE_MAY_IMPORT = ('pydantic', 'django.test', 'studio.agent.tools.base')
#: Where an app may import the studio.
_APPS_MAY_IMPORT_STUDIO = (
    'apps/ai/agent_registry/', 'apps/teammates/agents/', 'apps/ai/framework/runner/tool_cards.py',
    'apps/projects/services/codebase_access_service.py', 'apps/sprints/services/comment_reply/tool_policy.py',
)


def imports(path: Path) -> list[str]:
    return [name for name in _IMPORT.findall(path.read_text()) if not name.startswith('.')]


class LayerTests(SimpleTestCase):
    def test_should_keep_the_tool_base_free_of_app_code(self) -> None:
        base = BACKEND / 'studio' / 'agent' / 'tools' / 'base'
        found = {
            f'{path.relative_to(BACKEND)}: {name}'
            for path in base.rglob('*.py')
            for name in imports(path)
            if name.split('.')[0] not in sys.stdlib_module_names and not name.startswith(_BASE_MAY_IMPORT)
        }
        self.assertEqual(found, set())

    def test_should_keep_apps_from_importing_the_studio(self) -> None:
        found = {
            str(path.relative_to(BACKEND))
            for path in (BACKEND / 'apps').rglob('*.py')
            if '__tests__' not in path.parts and not str(path.relative_to(BACKEND)).startswith(_APPS_MAY_IMPORT_STUDIO)
            and any(name == 'studio' or name.startswith('studio.') for name in imports(path))
        }
        self.assertEqual(found, set())
