"""What the teammate's deployment tools read: logs made short, any environment's, without asking twice."""

from __future__ import annotations

from unittest import mock

from django.core.cache import cache
from django.test import TestCase

from apps.previews.__tests__._factories import seed_starter_project

from apps.deployments.enums import DeploymentState
from apps.deployments.models import Deployment
from apps.deployments.errors import DeployRefused
from apps.deployments.services import (
    AgentEnvironment,
    DeployReadout,
    DeploySetups,
    DeployTargets,
    Environments,
    LogDigest,
    RuntimeLogs,
)
from apps.deployments.__tests__._fake_redis import FakeRedis
from apps.deployments.__tests__.tests_runtime import LOCAL_CACHE, SENT
from apps.deployments.__tests__.tests_environments import _online_machine, _targets


@LOCAL_CACHE
class DeployReadoutTests(TestCase):
    def setUp(self) -> None:
        cache.clear()
        self.project = seed_starter_project()
        self.machine = _online_machine(self.project)
        DeploySetups().update(self.project, **_targets(self.machine))
        self.staging = Environments.staging(self.project)
        self.live = Deployment.objects.create(
            machine=self.machine, environment=self.staging, name=self.staging.label, compose_file='compose.yml',
            state=DeploymentState.SUCCEEDED, log='step 1\nERROR: no space\nstep 2\n',
        )
        for target, name in ((SENT, 'layer'), ('apps.deployments.services.runtime_logs.redis_client', 'redis')):
            patcher = mock.patch(target, return_value=FakeRedis() if name == 'redis' else mock.Mock(group_send=mock.AsyncMock()))
            patcher.start()
            self.addCleanup(patcher.stop)
        self.readout = DeployReadout(self.project)
        self.target = DeployTargets.of(DeploySetups.of(self.project), 'staging')

    def test_should_wait_for_the_first_lines_rather_than_answer_empty(self) -> None:
        def arrive(_seconds: float) -> None:
            RuntimeLogs.receive(self.machine.pk, {'id': str(self.live.pk), 'lines': ['web-1  | 2026-11-21T18:12:03Z up']})

        with mock.patch('apps.deployments.services.deploy_readout.time.sleep', side_effect=arrive) as slept:
            answer, status = self.readout.runtime_logs(self.target)

        self.assertEqual((status, slept.call_count), (200, 1))
        self.assertIn('18:12:03 web | up', answer)

    def test_should_pick_an_environment_by_name_and_say_which_ones_there_are(self) -> None:
        DeployTargets.create(DeploySetups.of(self.project), name='Demo', kind='other')
        environments = AgentEnvironment(self.project)

        idle, nothing = self.readout.runtime_logs(environments.pick('demo'))

        self.assertEqual((nothing, idle), (409, 'Nothing of Demo is live yet, so nothing is running to read the logs of.'))
        self.assertEqual(environments.pick().pk, self.target.pk)
        with self.assertRaisesMessage(DeployRefused, 'Demo'):
            environments.pick('Nowhere')

    def test_should_narrow_a_deploys_log_to_its_errors(self) -> None:
        answer, status = self.readout.deploy_log(str(self.live.pk), LogDigest(errors_only=True))

        self.assertEqual(status, 200)
        self.assertTrue(answer.endswith('ERROR: no space'))
        self.assertNotIn('step 1', answer)
