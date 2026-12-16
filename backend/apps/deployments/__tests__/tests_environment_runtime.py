"""Whether what an environment serves is running, from what its servers last reported, and its project told only when
that changes."""

from __future__ import annotations

from datetime import timedelta
from unittest import mock

from django.test import TestCase
from django.utils import timezone
from rest_framework.test import APITestCase

from apps.machines.enums import MachineState
from apps.machines.models import Machine
from apps.machines.tasks import sweep_machines
from apps.previews.__tests__._factories import seed_starter_project

from apps.deployments.enums import DeploymentState, EnvironmentKind, RuntimeState
from apps.deployments.models import Deployment
from apps.deployments.services import (
    DeploySetups,
    DeployTargets,
    EnvironmentRuntime,
    Environments,
    RuntimeEvents,
    TargetDeploys,
)
from apps.deployments.__tests__.tests_environments import _online_machine, _targets

WEB = [{'service': 'web', 'port': 3000}]
BUS = 'apps.deployments.services.environment_runtime_events.RealtimeBus'


class RuntimeCase(TestCase):
    def setUp(self) -> None:
        self.project = seed_starter_project()
        self.machine = _online_machine(self.project)
        setup = DeploySetups().update(self.project, **_targets(self.machine), web_services=WEB)
        self.target = DeployTargets.of(setup, EnvironmentKind.STAGING)
        self.staging = Environments.staging(self.project)

    def _serve(self) -> Deployment:
        return Deployment.objects.create(
            machine=self.machine, environment=self.staging, name=self.staging.label, compose_file='compose.yml', state=DeploymentState.SUCCEEDED,
        )

    def _report(self, *containers: tuple[str, str, str], machine: Machine | None = None) -> None:
        """What a server says it runs: `(service, state, health)` for each container of staging's Compose project."""
        Machine.objects.filter(pk=(machine or self.machine).pk).update(containers=[
            {'name': f'{self.staging.label}-{service}-1', 'service': service, 'state': state, 'health': health, 'group': self.staging.label, 'group_kind': 'compose'}
            for service, state, health in containers
        ])

    def _health(self):
        return EnvironmentRuntime.of(TargetDeploys(self.target).served())


class EnvironmentRuntimeTests(RuntimeCase):
    def test_should_say_nothing_runs_before_anything_is_served(self) -> None:
        self.assertEqual(self._health().state, RuntimeState.NONE)

    def test_should_be_running_when_every_service_runs(self) -> None:
        self._serve()
        self._report(('web', 'running', 'healthy'), ('worker', 'running', ''), ('db', 'running', 'starting'))

        self.assertEqual((self._health().state, self._health().detail), (RuntimeState.RUNNING, ''))

    def test_should_be_degraded_naming_the_services_stopped_or_failing_their_health_check(self) -> None:
        self._serve()
        self._report(('web', 'running', 'healthy'), ('worker', 'exited', ''), ('api', 'running', 'unhealthy'))

        health = self._health()

        self.assertEqual((health.state, health.detail), (RuntimeState.DEGRADED, 'api and worker are not running.'))

    def test_should_be_down_when_none_of_its_services_runs(self) -> None:
        self._serve()
        self._report(('web', 'exited', ''), ('worker', 'restarting', ''))

        self.assertEqual((self._health().state, self._health().detail), (RuntimeState.DOWN, 'None of its services is running.'))

    def test_should_be_down_when_its_server_is_offline(self) -> None:
        self._serve()
        self._report(('web', 'running', ''))
        Machine.objects.filter(pk=self.machine.pk).update(state=MachineState.OFFLINE)

        self.assertEqual((self._health().state, self._health().detail), (RuntimeState.DOWN, 'Its server, Staging box, is offline.'))


class EnvironmentRuntimeEventsTests(RuntimeCase):
    def setUp(self) -> None:
        super().setUp()
        patcher = mock.patch(BUS)
        self.bus = patcher.start()
        self.addCleanup(patcher.stop)
        self._serve()

    def _told(self) -> list[tuple]:
        """What staging's project was told about staging: every environment on the server is told about itself."""
        calls = self.bus.environment.publish.call_args_list
        return [call.args for call in calls if str(self.target.pk) in call.kwargs['environments']]

    def test_should_tell_the_project_once_when_how_it_runs_changes(self) -> None:
        told = (self.project.pk, 'changed')
        self._report(('web', 'running', ''))
        RuntimeEvents.reported(self.machine.pk)
        RuntimeEvents.reported(self.machine.pk)
        self._report(('web', 'exited', ''))
        RuntimeEvents.reported(self.machine.pk)

        self.assertEqual(self._told(), [told, told])

    def test_should_tell_the_project_when_the_sweep_finds_its_server_silent(self) -> None:
        self._report(('web', 'running', ''))
        RuntimeEvents.reported(self.machine.pk)
        Machine.objects.filter(pk=self.machine.pk).update(last_seen_at=timezone.now() - timedelta(minutes=5))

        sweep_machines()

        self.assertEqual((len(self._told()), self._health().state), (2, RuntimeState.DOWN))

    def test_should_tell_the_project_when_one_of_its_servers_goes_offline_though_what_it_serves_still_runs(self) -> None:
        other = _online_machine(self.project, name='Worker box')
        Machine.objects.filter(pk=other.pk).update(infrastructure_id=self.machine.infrastructure_id)
        self._report(('web', 'running', ''))
        RuntimeEvents.reported(self.machine.pk)
        Machine.objects.filter(pk=other.pk).update(state=MachineState.OFFLINE)
        RuntimeEvents.reported(other.pk)

        self.assertEqual((len(self._told()), self._health().state), (2, RuntimeState.RUNNING))


class EnvironmentRuntimeApiTests(APITestCase):
    def test_should_list_each_environment_with_how_what_it_serves_runs(self) -> None:
        project = seed_starter_project()
        machine = _online_machine(project)
        DeploySetups().update(project, **_targets(machine), web_services=WEB)
        self.client.force_authenticate(project.user)

        listed = self.client.get(f'/api/deployments/{project.pk}/targets/').data

        self.assertEqual({each['runtime']['state'] for each in listed}, {'none'})
        self.assertEqual({(each['servers']['total'], each['servers']['online']) for each in listed}, {(1, 1)})

    def test_should_list_each_branch_with_how_what_it_serves_runs(self) -> None:
        project = seed_starter_project()
        self.client.force_authenticate(project.user)
        Environments.staging(project)

        listed = self.client.get(f'/api/deployments/{project.pk}/environments/').data

        self.assertEqual([each['runtime'] for each in listed], [{'state': 'none', 'detail': ''}])
