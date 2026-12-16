"""What a deployed environment runs that leaves it open, read off its servers and its variables."""

from __future__ import annotations

from django.test import SimpleTestCase, TestCase

from apps.deployments.__tests__.tests_environments import _online_machine, _variable
from apps.deployments.enums import DeploymentState
from apps.deployments.models import Deployment
from apps.deployments.services import Environments
from apps.machines.models import Machine
from apps.previews.__tests__._factories import seed_starter_project

from apps.security.services import InfrastructureChecks, LiveEnvironment, LiveEnvironments, ProjectMap


def _live(*containers: dict, plain_keys: frozenset[str] = frozenset()) -> LiveEnvironment:
    return LiveEnvironment(name='Production', kind='production', containers=tuple(('box-1', each) for each in containers), plain_keys=plain_keys)


class InfrastructureChecksTests(SimpleTestCase):
    def test_should_flag_a_database_open_on_every_address_but_not_one_kept_to_the_server(self) -> None:
        found = InfrastructureChecks().findings([_live(
            {'service': 'db', 'ports': ['25432→5432/tcp']},
            {'service': 'cache', 'ports': ['127.0.0.1:6379→6379/tcp']},
            {'service': 'web', 'ports': ['8080→3000/tcp']},
        )])

        self.assertEqual([(each.title, each.severity, each.location['service'], each.location['port']) for each in found], [
            ('PostgreSQL is open to the internet', 'high', 'db', 25432),
        ])
        self.assertEqual((found[0].kind, found[0].location['environment'], found[0].location['server']), ('infrastructure', 'Production', 'box-1'))

    def test_should_flag_a_container_that_can_control_its_server(self) -> None:
        found = InfrastructureChecks().findings([_live({'service': 'agent', 'privileged': True, 'docker_socket': True})])

        self.assertEqual([each.rule for each in found], ['privileged-container', 'docker-socket'])

    def test_should_flag_a_credential_kept_as_a_plain_variable(self) -> None:
        found = InfrastructureChecks().findings([_live(plain_keys=frozenset({'DB_PASSWORD', 'PORT', 'STRIPE_API_KEY'}))])

        self.assertEqual([each.title for each in found], ['DB_PASSWORD is not marked secret', 'STRIPE_API_KEY is not marked secret'])
        self.assertNotEqual(found[0].fingerprint, found[1].fingerprint)

    def test_should_put_each_environment_and_its_services_on_the_map(self) -> None:
        live = _live({'service': 'web'}, {'service': 'db'}, {'service': 'web'})

        self.assertEqual(ProjectMap.of([], [live])['environments'], [{'name': 'Production', 'kind': 'production', 'services': ['db', 'web']}])


class LiveEnvironmentsTests(TestCase):
    def test_should_read_what_a_served_environment_runs_and_which_variables_are_plain(self) -> None:
        project = seed_starter_project()
        machine = _online_machine(project)
        staging = Environments.staging(project)
        Deployment.objects.create(machine=machine, environment=staging, name=staging.label, compose_file='compose.yml', state=DeploymentState.SUCCEEDED)
        Machine.objects.filter(pk=machine.pk).update(containers=[
            {'service': 'db', 'group': staging.label, 'group_kind': 'compose', 'ports': ['5432→5432/tcp']},
            {'service': 'web', 'group': 'someone-else', 'group_kind': 'compose'},
        ])
        _variable(project, 'DB_PASSWORD', 'hunter2', environment=staging)
        _variable(project, 'API_KEY', 'sk-1', environment=staging, is_secret=True)

        (live,) = LiveEnvironments.of(project)

        self.assertEqual((live.name, [container['service'] for _, container in live.containers]), ('Staging', ['db']))
        self.assertEqual(live.plain_keys, frozenset({'DB_PASSWORD'}))

    def test_should_leave_out_an_environment_serving_nothing(self) -> None:
        project = seed_starter_project()
        Environments.staging(project)

        self.assertEqual(LiveEnvironments.of(project), [])
