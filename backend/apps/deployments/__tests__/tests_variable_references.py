"""Variables that refer to the environment they deploy to and to each other: written as `{env.configs…}` and
`{env.variables.NAME}`, checked when saved, and handed to the server as plain values once resolved."""

from __future__ import annotations

import json
from types import SimpleNamespace
from unittest import mock

from django.test import SimpleTestCase, TestCase, override_settings
from rest_framework.test import APITestCase

from apps.previews.__tests__._factories import seed_starter_project
from apps.previews.services import PreviewVariableInvalid, VariableReferenceSyntax
from utils.secret_box import SecretBox

from apps.deployments.enums import EnvironmentKind
from apps.deployments.errors import DeployRefused
from apps.deployments.services import (
    DeploySetups,
    DeployTargets,
    EnvironmentConfigs,
    EnvironmentDeploys,
    Environments,
    VariableResolution,
)
from apps.deployments.services.compose_services import ComposeServices
from apps.deployments.services.deploy_settings import DeploySettings
from apps.deployments.web_entry import WebEntry
from apps.deployments.__tests__.tests_environments import COMMIT, IN_MEMORY, _online_machine, _targets, _variable

COMPOSE = b"""
services:
  api:
    build: ./api
    expose: ["8000"]
    ports: ["8001:8000"]
  web:
    build: ./web
  worker:
    build: ./api
"""


def _configs(read=None, tuning: dict | None = None) -> EnvironmentConfigs:
    """A branch of `shop` on the server `box`, `web` served at its own address, its Compose file as above."""
    return EnvironmentConfigs(
        name='shop-3f9a-feat-pay-a1b2', kind='feature', branch='feat/pay', settings=DeploySettings(compose_file='compose.yml', tuning=tuning or {}),
        machine=SimpleNamespace(subdomain='box'), web=[WebEntry('web', 3000, 'shop-3f9a-feat-pay-a1b2')],
        read_services=read or (lambda: ComposeServices.parse(COMPOSE, 'compose.yml')),
    )


class ReferenceSyntaxTests(SimpleTestCase):
    def test_should_take_references_to_the_environment_its_services_and_other_variables(self) -> None:
        for value in ('http://localhost:{env.configs.services.api.port}', '{env.variables.API_KEY}', '{env.configs.branch}', 'a {{ brace', 'plain'):
            self.assertEqual(VariableReferenceSyntax.problem(value), '', value)

    def test_should_say_what_is_wrong_with_a_reference_that_names_nothing_or_is_not_closed(self) -> None:
        self.assertIn('names nothing a variable can refer to', VariableReferenceSyntax.problem('{env.configs.services.api.colour}'))
        self.assertIn('names nothing a variable can refer to', VariableReferenceSyntax.problem('{env.secrets.X}'))
        self.assertIn('is not a whole reference', VariableReferenceSyntax.problem('http://{env.configs.services.api.host'))

    def test_should_write_a_doubled_brace_as_one(self) -> None:
        self.assertEqual(VariableReferenceSyntax.substitute('{{"a": "{env.configs.kind}"}}', lambda reference: 'feature'), '{"a": "feature"}}')


@override_settings(MACHINE_DOMAIN='example.dev')
class ResolutionTests(SimpleTestCase):
    def _resolved(self, **values: str) -> dict[str, str]:
        return VariableResolution(values, _configs()).resolve()

    def test_should_fill_in_the_environment_its_services_and_other_variables(self) -> None:
        resolved = self._resolved(
            API_URL='http://localhost:{env.configs.services.api.port}',
            INTERNAL='{env.configs.services.api.internal_url}',
            SITE='{env.configs.services.web.url}',
            CALLBACK='{env.variables.SITE}/auth/{env.configs.branch}',
            WHERE='{env.configs.name} ({env.configs.kind})',
        )

        self.assertEqual(resolved, {
            'API_URL': 'http://localhost:8001',
            'INTERNAL': 'http://api:8000',
            'SITE': 'https://shop-3f9a-feat-pay-a1b2.box.example.dev',
            'CALLBACK': 'https://shop-3f9a-feat-pay-a1b2.box.example.dev/auth/feat/pay',
            'WHERE': 'shop-3f9a-feat-pay-a1b2 (feature)',
        })

    def test_should_refuse_a_loop_and_a_variable_not_set(self) -> None:
        with self.assertRaisesMessage(DeployRefused, 'A and B refer to each other in a loop: A → B → A.'):
            self._resolved(A='{env.variables.B}', B='{env.variables.A}')
        with self.assertRaisesMessage(DeployRefused, 'A refers to MISSING, which this environment does not set.'):
            self._resolved(A='{env.variables.MISSING}')

    def test_should_say_what_a_service_does_not_have(self) -> None:
        for value, said in (
            ('{env.configs.services.cache.port}', 'cache is not a service of compose.yml'),
            ('{env.configs.services.api.url}', 'api receives no web traffic, so it has no address'),
            ('{env.configs.services.worker.port}', 'worker opens no port on the server in compose.yml or its settings'),
            ('{env.configs.services.worker.target_port}', 'compose.yml does not say the port worker listens on'),
        ):
            with self.subTest(value), self.assertRaisesMessage(DeployRefused, said):
                self._resolved(X=value)

    def test_should_give_the_port_a_target_opens_in_place_of_the_compose_files(self) -> None:
        configs = _configs(tuning={'ports': {'api': [{'published': 9100, 'target': 8000}], 'web': []}})

        self.assertEqual(VariableResolution({'API': '{env.configs.services.api.port}'}, configs).resolve(), {'API': '9100'})
        with self.assertRaisesMessage(DeployRefused, 'web opens no port on the server'):
            VariableResolution({'WEB': '{env.configs.services.web.port}'}, configs).resolve()

    def test_should_read_the_compose_file_only_when_a_value_names_one_of_its_services(self) -> None:
        read = mock.Mock(return_value=ComposeServices.parse(COMPOSE, 'compose.yml'))

        VariableResolution({'A': '{env.configs.services.web.url}', 'B': '{env.configs.kind}'}, _configs(read)).resolve()
        read.assert_not_called()
        VariableResolution({'A': '{env.configs.services.api.port}', 'B': '{env.configs.services.api.target_port}'}, _configs(read)).resolve()
        read.assert_called_once()


class SavedReferenceTests(TestCase):
    def test_should_refuse_a_variable_whose_reference_names_nothing_when_it_is_saved(self) -> None:
        project = seed_starter_project()

        with self.assertRaisesMessage(PreviewVariableInvalid, 'names nothing a variable can refer to'):
            _variable(project, 'API_URL', 'http://{env.configs.services.api.address}')

    def test_should_refuse_a_variable_that_refers_to_itself_when_it_is_saved(self) -> None:
        project = seed_starter_project()

        with self.assertRaisesMessage(PreviewVariableInvalid, 'SAMPLE cannot refer to itself.'):
            _variable(project, 'SAMPLE', 'x {env.variables.SAMPLE}')


@IN_MEMORY
class ResolvedOnDeployTests(TestCase):
    def test_should_hand_its_server_plain_values_with_its_own_address_in_them(self) -> None:
        project = seed_starter_project()
        DeploySetups().update(project, **_targets(_online_machine(project)), web_services=[{'service': 'web', 'port': 3000}])
        staging = Environments.staging(project)
        _variable(project, 'SITE_URL', '{env.configs.services.web.url}')
        _variable(project, 'API_URL', 'http://localhost:{env.configs.services.api.port}')
        with mock.patch.multiple(
            'apps.deployments.services.environment_deploys.PreviewSource',
            default_branch=mock.Mock(return_value='main'), commit=mock.Mock(return_value=COMMIT), link=mock.Mock(return_value='https://codeload.example/a.tar.gz'),
        ), mock.patch('apps.deployments.services.compose_services.PreviewSource.read', return_value=COMPOSE) as read, \
                mock.patch('apps.machines.tasks.point_machine_dns.delay'):
            deployment = EnvironmentDeploys().deploy(staging)

        sent = json.loads(SecretBox.default().open(deployment.sealed_instructions))['variables']
        self.assertEqual(sent['API_URL'], 'http://localhost:8001')
        self.assertEqual(sent['SITE_URL'], f"https://{deployment.addresses[0]['host']}")
        read.assert_called_once_with('compose.yml', COMMIT.sha)


@override_settings(MACHINE_DOMAIN='example.dev')
class ResolveEachTests(SimpleTestCase):
    def test_should_show_each_value_on_its_own_hide_what_uses_a_secret_and_say_why_one_cannot_be(self) -> None:
        values = {
            'TOKEN': 's3cret-value',
            'AUTH': 'Bearer {env.variables.TOKEN}',
            'SITE': '{env.configs.services.web.url}',
            'BROKEN': '{env.configs.services.cache.port}',
            'PLAIN': 'no references',
        }

        shown = VariableResolution(values, _configs(), frozenset({'TOKEN'})).resolve_each()

        self.assertEqual([(each.key, each.value, each.is_hidden, bool(each.problem)) for each in shown], [
            ('AUTH', '', True, False),
            ('SITE', 'https://shop-3f9a-feat-pay-a1b2.box.example.dev', False, False),
            ('BROKEN', '', False, True),
        ])


@IN_MEMORY
class ResolvedVariablesApiTests(APITestCase):
    def setUp(self) -> None:
        self.project = seed_starter_project()
        self.setup = DeploySetups().update(self.project, **_targets(_online_machine(self.project)), web_services=[{'service': 'web', 'port': 3000}])
        _variable(self.project, 'SITE_URL', '{env.configs.services.web.url}')
        _variable(self.project, 'WHERE', '{env.configs.branch}')
        self.client.force_authenticate(self.project.user)

    def _resolved(self, kind: str) -> dict:
        target = DeployTargets.of(self.setup, kind)
        with mock.patch('apps.deployments.services.target_configs.PreviewSource.default_branch', return_value='main'):
            return self.client.get(f'/api/deployments/{self.project.pk}/targets/{target.pk}/variables/resolved/').data

    def test_should_show_stagings_variables_with_its_own_address_and_branch(self) -> None:
        answered = self._resolved(EnvironmentKind.STAGING)

        values = {each['key']: each['value'] for each in answered['variables']}
        self.assertEqual(values['WHERE'], 'main')
        self.assertTrue(values['SITE_URL'].startswith(f"https://{Environments.staging(self.project).label}."))

    def test_should_show_a_feature_environments_with_branch_in_place_of_each_branchs_own(self) -> None:
        answered = self._resolved(EnvironmentKind.FEATURE)

        values = {each['key']: each['value'] for each in answered['variables']}
        self.assertEqual(values['WHERE'], '<branch>')
        self.assertTrue(values['SITE_URL'].startswith('https://<branch>.'))
