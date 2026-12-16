"""What a deploy pushes to the browser: how it stands to its project's members as it starts, moves on and ends, and
each part of its build log to whoever has it open."""

from __future__ import annotations

from unittest import mock

from django.test import TestCase

from apps.previews.__tests__._factories import seed_starter_project

from apps.deployments.enums import DeploymentState
from apps.deployments.models import Deployment
from apps.deployments.services import DeploymentProgress, Deployments, Environments
from apps.deployments.__tests__.tests_environments import _online_machine

BUS = 'apps.deployments.services.deploy_events.RealtimeBus'


class DeployEventsTests(TestCase):
    def setUp(self) -> None:
        self.project = seed_starter_project()
        self.machine = _online_machine(self.project)
        environment = Environments.staging(self.project)
        self.deployment = Deployment.objects.create(
            machine=self.machine, environment=environment, name=environment.label, compose_file='compose.yml',
            state=DeploymentState.RUNNING,
        )
        self.id = str(self.deployment.pk)
        patcher = mock.patch(BUS)
        self.bus = patcher.start()
        self.addCleanup(patcher.stop)

    def test_should_push_each_part_of_the_build_log_with_where_it_starts_and_ends(self) -> None:
        DeploymentProgress.log(self.machine.pk, {'id': self.id, 'lines': ['Downloading', 'Built']})
        DeploymentProgress.log(self.machine.pk, {'id': self.id, 'lines': ['Started']})

        sent = [call.kwargs for call in self.bus.deploy_log.publish.call_args_list]
        self.assertEqual(sent, [
            {'at': 0, 'cursor': 18, 'text': 'Downloading\nBuilt\n'},
            {'at': 18, 'cursor': 26, 'text': 'Started\n'},
        ])
        self.assertEqual(self.bus.deploy_log.publish.call_args.args, (self.id, 'appended'))

    def test_should_push_how_it_stands_to_the_project_as_it_moves_on_and_ends(self) -> None:
        DeploymentProgress.stage(self.machine.pk, {'id': self.id, 'stage': 'build', 'service': 'web'})
        DeploymentProgress.finish(self.machine.pk, {'id': self.id, 'ok': True})
        DeploymentProgress.finish(self.machine.pk, {'id': self.id, 'ok': True})

        sent = [(call.args, call.kwargs['deployment']['stage'], call.kwargs['deployment']['state']) for call in self.bus.deploy.publish.call_args_list]
        self.assertEqual(sent, [
            ((self.project.pk, 'changed'), 'build', 'running'),
            ((self.project.pk, 'changed'), 'build', 'succeeded'),
        ])

    def test_should_push_a_stopped_deploy(self) -> None:
        Deployments.stop(self.deployment, user=self.project.user)

        self.assertEqual(self.bus.deploy.publish.call_args.kwargs['deployment']['state'], 'stopped')
