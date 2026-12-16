"""The session's tools address, kept where only the sandbox user can read it."""

from __future__ import annotations

import tempfile
from pathlib import Path

from django.test import SimpleTestCase

from services.claude_code.server.tools_address_file import ToolsAddressFile


class ToolsAddressFileTests(SimpleTestCase):
    def test_should_keep_the_newest_readable_by_its_owner_only(self) -> None:
        with tempfile.TemporaryDirectory() as home:
            path = Path(home) / '.blacksmith' / 'tools-address'
            addresses = ToolsAddressFile(path)

            addresses.write('http://gate/old/agent')
            addresses.write('http://gate/new/agent')

            self.assertEqual(path.read_text(), 'http://gate/new/agent')
            self.assertEqual(path.stat().st_mode & 0o777, 0o600)
            self.assertEqual(path.parent.stat().st_mode & 0o777, 0o700)
            self.assertFalse(path.with_suffix('.partial').exists())
