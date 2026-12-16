"""The container's own copy of a session."""
from __future__ import annotations

import tempfile
from pathlib import Path

from django.test import SimpleTestCase

from services.claude_code.server.saved_session import SavedSession

SESSION = '0b1c2d3e-0000-4000-8000-000000000000'


class SavedSessionTests(SimpleTestCase):
    def test_should_forget_the_local_copy_of_a_session(self) -> None:
        home = Path(tempfile.mkdtemp())
        copy = home / '.claude' / 'projects' / '-workspace--worktrees-job-tree' / f'{SESSION}.jsonl'
        copy.parent.mkdir(parents=True)
        copy.write_text('{}\n')

        SavedSession(home).forget(SESSION)

        self.assertFalse(copy.exists())
