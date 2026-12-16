"""Removing an environment with what is its alone: its servers too, when nothing else deploys to them and whoever
removes it may remove servers."""

from __future__ import annotations

from unittest import mock

from django.test import TestCase

from apps.previews.__tests__._factories import seed_starter_project

from apps.deployments.services import DeployTargets, DeploySetups, EnvironmentRemoval
from apps.deployments.__tests__.tests_environments import _online_machine


class EnvironmentRemovalTests(TestCase):
    def setUp(self) -> None:
        self.project = seed_starter_project()
        self.machine = _online_machine(self.project)
        self.setup = DeploySetups.of(self.project)
        self.live = DeployTargets.create(self.setup, name='Production', kind='production')
        DeployTargets.aim(self.live, self.machine.infrastructure)

    def test_should_take_its_servers_when_nothing_else_deploys_to_them(self) -> None:
        plan = EnvironmentRemoval.plan(self.live, can_manage_machines=True)

        with mock.patch('apps.deployments.services.environment_removal.MachineLinks.remove') as remove:
            EnvironmentRemoval().remove(self.live, can_manage_machines=True)

        self.assertEqual((plan.servers, plan.removes_servers, plan.shared_with), (('Staging box',), True, ()))
        remove.assert_called_once_with(self.machine)
        self.assertFalse(type(self.live).objects.filter(pk=self.live.pk).exists())

    def test_should_keep_servers_another_environment_deploys_to_and_say_which(self) -> None:
        staging = DeployTargets.create(self.setup, name='Staging', kind='staging')
        DeployTargets.aim(staging, self.machine.infrastructure)

        plan = EnvironmentRemoval.plan(self.live, can_manage_machines=True)
        with mock.patch('apps.deployments.services.environment_removal.MachineLinks.remove') as remove:
            EnvironmentRemoval().remove(self.live, can_manage_machines=True)

        self.assertEqual((plan.removes_servers, plan.shared_with), (False, (f'{self.project.name} / Staging',)))
        remove.assert_not_called()

    def test_should_keep_servers_for_whoever_may_not_remove_them(self) -> None:
        self.assertFalse(EnvironmentRemoval.plan(self.live, can_manage_machines=False).removes_servers)
