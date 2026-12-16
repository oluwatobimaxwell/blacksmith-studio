"""A web service's port in its container left to its Compose file: read at the commit each deploy deploys, so every
branch of a feature environment follows its own file, and refused in a sentence when the file says none."""

from __future__ import annotations

import json
from types import SimpleNamespace
from unittest import mock

from django.test import SimpleTestCase, TestCase

from apps.previews.__tests__._factories import seed_starter_project
from utils.secret_box import SecretBox

from apps.deployments.errors import DeployRefused
from apps.deployments.services import DeploySetups, EnvironmentDeploys, Environments
from apps.deployments.services.compose_services import ComposeServices
from apps.deployments.services.deploy_settings import DeploySettings
from apps.deployments.services.target_overrides import TargetOverrides
from apps.deployments.services.web_ports import WebPorts
from apps.deployments.__tests__.tests_environments import COMMIT, IN_MEMORY, _online_machine, _targets

COMPOSE = b'services:\n  web:\n    build: .\n    expose: ["5173"]\n  worker:\n    build: .\n'


def _settings(*web: dict) -> DeploySettings:
    return DeploySettings(compose_file='compose.yml', web_services=web)


def _read() -> list:
    return ComposeServices.parse(COMPOSE, 'compose.yml')


class WebPortsTests(SimpleTestCase):
    def test_should_take_a_port_left_to_the_file_from_the_file_and_keep_one_set(self) -> None:
        resolved = WebPorts.resolved(_settings({'service': 'web', 'port': None}), _read)

        self.assertEqual(resolved.web_services, ({'service': 'web', 'port': 5173},))
        read = mock.Mock()
        self.assertEqual(WebPorts.resolved(_settings({'service': 'web', 'port': 3000}), read).web_services[0]['port'], 3000)
        read.assert_not_called()

    def test_should_say_when_the_file_does_not_say_the_port_or_has_no_such_service(self) -> None:
        for service, said in (('worker', 'compose.yml does not say the port worker listens on'), ('api', 'api receives web traffic, but it is not a service')):
            with self.subTest(service), self.assertRaisesMessage(DeployRefused, said):
                WebPorts.resolved(_settings({'service': service, 'port': None}), _read)

    def test_should_keep_a_web_service_without_a_port_as_one_read_at_deploy(self) -> None:
        self.assertEqual(TargetOverrides.checked('web_services', [{'service': 'web', 'port': None}]), [{'service': 'web', 'port': None}])


@IN_MEMORY
class WebPortOnDeployTests(TestCase):
    def test_should_route_to_the_port_the_deployed_commits_file_says(self) -> None:
        project = seed_starter_project()
        DeploySetups().update(project, **_targets(_online_machine(project)), web_services=[{'service': 'web', 'port': None}])
        with mock.patch.multiple(
            'apps.deployments.services.environment_deploys.PreviewSource',
            default_branch=mock.Mock(return_value='main'), commit=mock.Mock(return_value=COMMIT), link=mock.Mock(return_value='https://codeload.example/a.tar.gz'),
        ), mock.patch('apps.deployments.services.compose_services.PreviewSource.read', return_value=COMPOSE), \
                mock.patch('apps.machines.tasks.point_machine_dns.delay'), \
                mock.patch('apps.machines.services.agent_channel.get_channel_layer', return_value=SimpleNamespace(group_send=mock.AsyncMock())):
            deployment = EnvironmentDeploys().deploy(Environments.staging(project))

        sent = json.loads(SecretBox.default().open(deployment.sealed_instructions))
        self.assertEqual([(route['service'], route['port']) for route in sent['web']], [('web', 5173)])
