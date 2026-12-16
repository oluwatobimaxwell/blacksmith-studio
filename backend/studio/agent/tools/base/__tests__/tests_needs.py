"""What a capability's tools need by default: what its folder declares."""

from __future__ import annotations

from django.test import SimpleTestCase

from studio.agent.tools.base import Capability, Needs, ToolRegistry


class NeedsTests(SimpleTestCase):
    def test_should_take_a_capabilitys_needs_from_its_folder(self) -> None:
        self.assertEqual(ToolRegistry.needs_of(Capability.PLANNING), (Needs.PROJECT,))

    def test_should_need_a_project_outside_the_capability_folders(self) -> None:
        self.assertEqual(ToolRegistry.needs_of(None), (Needs.PROJECT,))
