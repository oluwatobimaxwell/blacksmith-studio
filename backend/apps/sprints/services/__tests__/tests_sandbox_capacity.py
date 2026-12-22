"""`SandboxCapacity`: the sandboxes one workspace may have, from its allowance and the launcher's answer."""

from __future__ import annotations

from unittest import mock

from django.core.cache import cache
from django.test import TestCase, override_settings

from apps.sprints.services.flow.sandbox_capacity import SandboxCapacity
from services.developer.container.errors import ContainerError


@override_settings(AGENT_SANDBOXES_ENABLED=True)
class SandboxCapacityTests(TestCase):
    def setUp(self) -> None:
        cache.delete(SandboxCapacity.CACHE_KEY)
        self.addCleanup(cache.delete, SandboxCapacity.CACHE_KEY)

    def test_should_ask_the_launcher_once_a_minute(self) -> None:
        with mock.patch('services.developer.container.launcher_engine.LauncherEngine') as engine:
            engine.return_value.capacity.return_value = (2, 3)

            self.assertEqual([SandboxCapacity().limit(), SandboxCapacity().limit()], [3, 3])

        engine.return_value.capacity.assert_called_once()

    @override_settings(WORKSPACE_MAX_SANDBOXES=4)
    def test_should_hold_a_workspace_to_its_allowance_on_a_bigger_server(self) -> None:
        with mock.patch('services.developer.container.launcher_engine.LauncherEngine') as engine:
            engine.return_value.capacity.return_value = (0, 20)

            self.assertEqual(SandboxCapacity().limit(), 4)

    @override_settings(WORKSPACE_MAX_SANDBOXES=4)
    def test_should_hold_a_workspace_to_the_server_when_it_runs_fewer(self) -> None:
        with mock.patch('services.developer.container.launcher_engine.LauncherEngine') as engine:
            engine.return_value.capacity.return_value = (0, 2)

            self.assertEqual(SandboxCapacity().limit(), 2)

    @override_settings(WORKSPACE_MAX_SANDBOXES=4)
    def test_should_fall_back_to_the_allowance_when_the_launcher_does_not_answer(self) -> None:
        with mock.patch('services.developer.container.launcher_engine.LauncherEngine') as engine:
            engine.return_value.capacity.side_effect = ContainerError('down')

            self.assertEqual(SandboxCapacity().limit(), 4)

    @override_settings(AGENT_SANDBOXES_ENABLED=False)
    def test_should_say_nothing_with_sandboxes_off(self) -> None:
        self.assertIsNone(SandboxCapacity().limit())
