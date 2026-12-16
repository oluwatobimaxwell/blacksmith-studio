"""Each kind of a project's environments deploying to its own target: the project's settings as defaults, what a
target overrides over them, isolated from the others, and its variables between the shared ones and each
environment's own."""

from __future__ import annotations

import json
from unittest import mock

from django.test import TestCase, override_settings
from rest_framework.test import APIClient, APITestCase

from apps.machines.models import Infrastructure, Machine
from apps.previews.__tests__._factories import seed_starter_project
from utils.secret_box import SecretBox

from apps.deployments.enums import DeploymentState, EnvironmentKind
from apps.deployments.errors import DeployRefused
from apps.deployments.models import Deployment, DeploySetup, Environment
from apps.deployments.services import environment_deploys
from apps.deployments.services import (
    DeploySetups,
    DeployTargets,
    EnvironmentDeploys,
    Environments,
    EnvironmentVariables,
    TargetDeploys,
    TargetRedeploys,
    TargetVariables,
)
from apps.deployments.__tests__.tests_environments import COMMIT, _online_machine, _targets, _variable

WEB = [{'service': 'web', 'port': 3000}]


def _target(setup, kind: str):
    """The project's environment of `kind`, made when it has none."""
    return DeployTargets.of(setup, kind) or DeployTargets.create(setup, name=EnvironmentKind(kind).label, kind=kind)


class OneServerStartTests(TestCase):
    def test_should_not_point_environments_made_in_infrastructures_at_the_projects_one_server(self) -> None:
        project = seed_starter_project()
        setup = DeploySetup.objects.create(project=project)
        DeployTargets.create(setup, name='Staging', kind=EnvironmentKind.STAGING)
        DeployTargets.create(setup, name='Production', kind=EnvironmentKind.PRODUCTION)
        machine = _online_machine(project)
        Infrastructure.objects.filter(pk=machine.infrastructure_id).update(project=project)

        targets = DeploySetups.of(project).targets.all()

        self.assertEqual([each.infrastructure_id for each in targets], [None, None])


class TargetSettingsTests(TestCase):
    def setUp(self) -> None:
        self.project = seed_starter_project()
        self.machine = _online_machine(self.project)
        self.setup = DeploySetups().update(self.project, **_targets(self.machine), web_services=WEB)

    def _target(self, kind: str):
        return _target(self.setup, kind)

    def test_should_take_the_projects_defaults_and_only_what_a_target_overrides(self) -> None:
        DeployTargets.override(self._target(EnvironmentKind.PRODUCTION), {
            'compose_file': 'compose.prod.yml', 'compose_files': ['compose.monitoring.yml'], 'replicas': {'web': 3},
        })
        setup = DeploySetups.of(self.project)

        production = DeployTargets.settings(setup, EnvironmentKind.PRODUCTION)
        staging = DeployTargets.settings(setup, EnvironmentKind.STAGING)

        self.assertEqual((production.compose_file, production.compose_files, production.tuning), ('compose.prod.yml', ('compose.monitoring.yml',), {'replicas': {'web': 3}}))
        self.assertEqual((staging.compose_file, staging.compose_files, staging.tuning, staging.web_services), ('compose.yml', (), {}, tuple(WEB)))

    def test_should_put_an_override_back_to_the_default_when_given_none(self) -> None:
        target = DeployTargets.override(self._target(EnvironmentKind.STAGING), {'health_wait_seconds': 120})
        DeployTargets.override(target, {'health_wait_seconds': None})

        self.assertEqual(target.overrides, {})

    def test_should_refuse_what_a_deploy_could_not_use(self) -> None:
        target = self._target(EnvironmentKind.PRODUCTION)
        for changes, said in (
            ({'replicas': {'web': 0}}, 'Replicas of web must be a whole number from 1 to 20.'),
            ({'resources': {'web': {'gpus': 1}}}, 'web sets gpus, which is not a resource a target can set.'),
            ({'compose_file': '../etc/passwd'}, 'must be a path inside the repository'),
            ({'branch': 'main'}, 'branch is not something a target can set.'),
            ({'ports': {'web': [{'published': 0, 'target': 80}]}}, 'The server port of web must be a whole number from 1 to 65535.'),
            ({'ports': {'web': [{'published': 8000, 'target': 80}], 'api': [{'published': 8000, 'target': 8000}]}}, 'web and api both open port 8000'),
        ):
            with self.assertRaisesMessage(DeployRefused, said):
                DeployTargets.override(target, changes)

    def test_should_give_every_feature_environment_the_one_feature_target(self) -> None:
        DeployTargets.override(self._target(EnvironmentKind.FEATURE), {'replicas': {'web': 2}})
        setup = DeploySetups.of(self.project)

        self.assertEqual(DeployTargets.settings(setup, EnvironmentKind.FEATURE).tuning, {'replicas': {'web': 2}})
        self.assertEqual(len([each for each in setup.targets.all() if each.kind == EnvironmentKind.FEATURE]), 1)


class TargetVariableTests(TestCase):
    def test_should_put_a_targets_variables_between_the_shared_ones_and_an_environments_own(self) -> None:
        project = seed_starter_project()
        machine = _online_machine(project)
        setup = DeploySetups().update(project, **_targets(machine), web_services=WEB)
        staging = Environments.staging(project)
        production = Environment.objects.create(project=project, kind=EnvironmentKind.PRODUCTION, label='shop-live')
        _variable(project, 'LEVEL', 'shared')
        _variable(project, 'ONLY_SHARED', 'yes')
        TargetVariables(_target(setup, EnvironmentKind.PRODUCTION)).create(key='LEVEL', value='target', is_secret=False, user=None)
        TargetVariables(_target(setup, EnvironmentKind.PRODUCTION)).create(key='SENTRY_DSN', value='dsn', is_secret=True, user=None)

        live = EnvironmentVariables().resolved(production).values['compose']
        staged = EnvironmentVariables().resolved(staging).values['compose']

        self.assertEqual((live['LEVEL'], live['ONLY_SHARED'], live['SENTRY_DSN']), ('target', 'yes', 'dsn'))
        self.assertEqual((staged['LEVEL'], 'SENTRY_DSN' in staged), ('shared', False))
        self.assertEqual([each.key for each in EnvironmentVariables().listing(production).target], ['LEVEL', 'SENTRY_DSN'])


@override_settings(MACHINE_DOMAIN='example.dev')
class TargetDeployTests(TestCase):
    def setUp(self) -> None:
        self.project = seed_starter_project()
        self.staging = Environments.staging(self.project)
        self.machine = _online_machine(self.project)
        self.setup = DeploySetups().update(self.project, **_targets(self.machine), web_services=WEB)
        source = mock.patch.multiple(
            'apps.deployments.services.environment_deploys.PreviewSource',
            default_branch=mock.Mock(return_value='main'), commit=mock.Mock(return_value=COMMIT),
            link=mock.Mock(return_value='https://codeload.example/a.tar.gz'),
        )
        source.start()
        self.addCleanup(source.stop)
        dns = mock.patch('apps.machines.tasks.point_machine_dns.delay')
        dns.start()
        self.addCleanup(dns.stop)

    def test_should_send_what_its_target_overrides_with_the_deploy(self) -> None:
        DeployTargets.override(_target(self.setup, EnvironmentKind.STAGING), {
            'compose_files': ['compose.staging.yml'], 'web_services': [{'service': 'api', 'port': 8000}],
            'resources': {'api': {'cpus': 0.5, 'memory_mb': 256}}, 'health_wait_seconds': 90,
        })

        deployment = EnvironmentDeploys().deploy(self.staging)
        sent = json.loads(SecretBox.default().open(deployment.sealed_instructions))

        self.assertEqual(sent['compose_files'], ['compose.staging.yml'])
        self.assertEqual([each['service'] for each in sent['web']], ['api'])
        self.assertEqual(sent['tuning'], {'resources': {'api': {'cpus': 0.5, 'memory_mb': 256}}, 'health_wait_seconds': 90})

    @override_settings(TEAM_APP_URL='https://team.example.com/')
    def test_should_put_the_studios_snip_script_only_in_a_feature_environments_pages(self) -> None:
        feature = Environments.ensure(self.project, EnvironmentKind.FEATURE, branch='feat/login')

        sent = {
            environment.kind: json.loads(SecretBox.default().open(EnvironmentDeploys().deploy(environment).sealed_instructions))
            for environment in (self.staging, feature)
        }

        self.assertEqual(
            [each['review'] for each in sent[EnvironmentKind.FEATURE]['web']],
            [{'script': 'https://team.example.com/snip.js', 'origins': ['https://team.example.com']}] * len(sent[EnvironmentKind.FEATURE]['web']),
        )
        self.assertFalse([each for each in sent[EnvironmentKind.STAGING]['web'] if 'review' in each])

    def test_should_deploy_the_branch_its_environment_names_else_the_one_set_before(self) -> None:
        self.staging.branch = 'develop'
        self.staging.save(update_fields=['branch'])
        before = DeployTargets.branch_for(self.setup, self.staging)
        DeployTargets.change(_target(self.setup, EnvironmentKind.STAGING), branch='release')

        EnvironmentDeploys().deploy(self.staging)

        self.assertEqual(before, 'develop')
        self.assertEqual(environment_deploys.PreviewSource.commit.call_args.kwargs['branch'], 'release')

    def test_should_deploy_a_feature_environment_from_its_own_branch(self) -> None:
        DeployTargets.change(_target(self.setup, EnvironmentKind.FEATURE), branch='release')
        feature = Environment(project=self.project, kind=EnvironmentKind.FEATURE, branch='feat/login')

        self.assertEqual(DeployTargets.branch_for(self.setup, feature), 'feat/login')

    def test_should_note_only_a_change_its_running_services_take_on_a_redeploy(self) -> None:
        target = _target(self.setup, EnvironmentKind.STAGING)

        DeployTargets.override(target, {'rolling_update': {'parallelism': 2}, 'health_wait_seconds': 30})
        after_rollout = target.changed_at
        DeployTargets.override(target, {'replicas': {'web': 2}})
        after_replicas = target.changed_at
        DeployTargets.change(target, name='Stage')
        after_rename = target.changed_at
        DeployTargets.change(target, branch='develop')

        self.assertIsNone(after_rollout)
        self.assertIsNotNone(after_replicas)
        self.assertEqual(after_rename, after_replicas)
        self.assertGreater(target.changed_at, after_replicas)

    def test_should_ask_for_a_redeploy_until_what_it_deploys_to_is_deployed_again(self) -> None:
        target = _target(self.setup, EnvironmentKind.STAGING)
        deployment = EnvironmentDeploys().deploy(self.staging)
        Deployment.objects.filter(pk=deployment.pk).update(state=DeploymentState.SUCCEEDED)
        self.client_api = APIClient()
        self.client_api.force_authenticate(self.project.user)
        url = f'/api/deployments/{self.project.pk}/targets/{target.pk}/'

        def needs_redeploy() -> bool:
            listed = self.client_api.get(f'/api/deployments/{self.project.pk}/targets/').data
            return next(each for each in listed if each['id'] == str(target.pk))['needs_redeploy']

        fresh = needs_redeploy()
        DeployTargets.override(target, {'replicas': {'web': 2}})
        stale = needs_redeploy()
        redeployed = self.client_api.post(f'{url}redeploy/')

        self.assertEqual((fresh, stale), (False, True))
        self.assertEqual((redeployed.status_code, len(redeployed.data), needs_redeploy()), (200, 1, False))
        self.assertEqual(self.staging.deployments.count(), 2)

    def test_should_ask_for_a_redeploy_once_a_variable_it_reads_changes(self) -> None:
        target = _target(self.setup, EnvironmentKind.STAGING)
        deployment = EnvironmentDeploys().deploy(self.staging)
        Deployment.objects.filter(pk=deployment.pk).update(state=DeploymentState.SUCCEEDED)

        fresh = TargetRedeploys.stale(target)
        TargetVariables(target).create(key='LEVEL', value='live', is_secret=False, user=None)
        stale = TargetRedeploys.stale(target)
        TargetRedeploys().redeploy(target)

        self.assertEqual((fresh, stale, TargetRedeploys.stale(target)), ([], [self.staging], []))

    def test_should_deploy_production_making_its_record_once_and_list_its_deploys(self) -> None:
        production = _target(self.setup, EnvironmentKind.PRODUCTION)

        first = TargetDeploys(production).deploy()
        Deployment.objects.filter(pk=first.pk).update(state=DeploymentState.SUCCEEDED)
        again = TargetDeploys(production).deploy()
        listing = TargetDeploys(production).listing()

        self.assertEqual(Environment.objects.filter(project=self.project, kind=EnvironmentKind.PRODUCTION).count(), 1)
        self.assertEqual((TargetDeploys(production).newest(), TargetDeploys(production).serving()), (again, first))
        self.assertEqual(([each.pk for each in listing.deployments], listing.live), ([again.pk, first.pk], [str(first.pk)]))

    def test_should_ask_for_a_server_before_deploying_an_environment_with_none(self) -> None:
        staging = _target(self.setup, EnvironmentKind.STAGING)
        DeployTargets.aim(staging, None)

        with self.assertRaisesMessage(DeployRefused, 'Add a server to Staging first'):
            TargetDeploys(staging).deploy()

    def test_should_refuse_a_feature_or_other_environment_and_one_its_type_does_not_go_to(self) -> None:
        newer = DeployTargets.create(self.setup, name='Spare', kind=EnvironmentKind.STAGING)
        _target(self.setup, EnvironmentKind.STAGING)
        refused = [
            _target(self.setup, EnvironmentKind.FEATURE),
            DeployTargets.create(self.setup, name='Demo', kind=EnvironmentKind.OTHER),
        ]

        for target in refused:
            with self.assertRaises(DeployRefused):
                TargetDeploys(target).deploy()
        with self.assertRaisesMessage(DeployRefused, 'staging deploys go to'):
            TargetDeploys(newer).deploy()
        self.assertEqual(TargetDeploys(_target(self.setup, EnvironmentKind.PRODUCTION)).refusal(), '')
        self.assertEqual(TargetDeploys(newer).listing().deployments, [])

    def test_should_refuse_to_send_overrides_to_a_runner_too_old_for_them(self) -> None:
        DeployTargets.override(_target(self.setup, EnvironmentKind.STAGING), {'replicas': {'web': 2}})
        Machine.objects.filter(pk=self.machine.pk).update(facts={'agent': '10'})

        with self.assertRaisesMessage(DeployRefused, 'cannot use what this target overrides'):
            EnvironmentDeploys().deploy(self.staging)

    def test_should_send_the_ports_it_opens_only_to_a_runner_that_opens_them(self) -> None:
        ports = {'web': [{'published': 8010, 'target': 3000}], 'worker': []}
        DeployTargets.override(_target(self.setup, EnvironmentKind.STAGING), {'ports': ports})
        Machine.objects.filter(pk=self.machine.pk).update(facts={'agent': '11'})

        with self.assertRaisesMessage(DeployRefused, 'cannot use what this target overrides'):
            EnvironmentDeploys().deploy(self.staging)
        Machine.objects.filter(pk=self.machine.pk).update(facts={'agent': '12'})
        sent = json.loads(SecretBox.default().open(EnvironmentDeploys().deploy(self.staging).sealed_instructions))

        self.assertEqual(sent['tuning'], {'ports': ports})


class TargetApiTests(APITestCase):
    def setUp(self) -> None:
        self.project = seed_starter_project()
        self.client.force_authenticate(self.project.user)
        self.machine = _online_machine(self.project)

    def url(self, rest: str = '') -> str:
        return f'/api/deployments/{self.project.pk}/targets/{rest}'

    def test_should_add_name_point_and_remove_environments_each_unique_by_name(self) -> None:
        made = self.client.post(self.url(), {'name': 'Production', 'kind': 'production', 'branch': 'main'}, format='json')
        feature = DeployTargets.create(DeploySetups.of(self.project), name='Previews', kind='feature', branch='main')
        again = self.client.post(self.url(), {'name': 'production', 'kind': 'other'}, format='json')
        other = self.client.post(self.url(), {'name': 'Demo', 'kind': 'other'}, format='json')
        changed = self.client.patch(self.url(f"{made.data['id']}/"), {'name': 'Live', 'branch': ' release ', 'infrastructure': str(self.machine.infrastructure_id)}, format='json')
        listed = self.client.get(self.url())
        removed = self.client.delete(self.url(f"{other.data['id']}/"))

        self.assertEqual((made.status_code, made.data['kind'], made.data['branch'], again.status_code), (201, 'production', 'main', 400))
        self.assertEqual(feature.branch, '')
        self.assertEqual(DeployTargets.change(feature, kind='other', branch='main').branch, 'main')
        self.assertEqual(DeployTargets.change(feature, kind='feature').branch, '')
        self.assertIn('called production already', str(again.data))
        self.assertEqual((changed.data['name'], changed.data['branch'], changed.data['infrastructure']), ('Live', 'release', self.machine.infrastructure_id))
        self.assertEqual([each['name'] for each in listed.data], ['Live', 'Previews', 'Demo'])
        self.assertEqual((removed.status_code, [each['name'] for each in self.client.get(self.url()).data]), (204, ['Live', 'Previews']))
        self.assertEqual(DeploySetups.target(DeploySetups.of(self.project), EnvironmentKind.PRODUCTION), self.machine.infrastructure)

    def test_should_list_production_then_staging_feature_and_other_oldest_first_within_each(self) -> None:
        setup = DeploySetups.of(self.project)
        for name, kind in (('Demo', 'other'), ('Previews', 'feature'), ('Staging', 'staging'), ('Production', 'production'), ('QA', 'staging')):
            DeployTargets.create(setup, name=name, kind=kind)

        listed = self.client.get(self.url())

        self.assertEqual([each['name'] for each in listed.data], ['Production', 'Staging', 'QA', 'Previews', 'Demo'])

    def test_should_set_an_environments_overrides_and_variables_and_say_why_one_is_refused(self) -> None:
        made = self.client.post(self.url(), {'name': 'Production', 'kind': 'production'}, format='json')
        target = f"{made.data['id']}/"

        overridden = self.client.patch(self.url(f'{target}overrides/'), {'replicas': {'web': 3}, 'health_wait_seconds': 60}, format='json')
        refused = self.client.patch(self.url(f'{target}overrides/'), {'replicas': {'web': 99}}, format='json')
        added = self.client.post(self.url(f'{target}variables/'), {'key': 'SENTRY_DSN', 'value': 'x', 'is_secret': True}, format='json')
        imported = self.client.post(self.url(f'{target}variables/import/'), {'text': 'LEVEL=live'}, format='json')
        shared = self.client.post(self.url(f'{target}variables/'), {'key': 'REGION', 'value': 'eu', 'is_secret': False, 'shared': True}, format='json')
        listed = self.client.get(self.url(f'{target}variables/'))
        missing = self.client.get(self.url('00000000-0000-0000-0000-000000000000/variables/'))

        self.assertEqual(overridden.data['overrides'], {'replicas': {'web': 3}, 'health_wait_seconds': 60})
        self.assertEqual((refused.status_code, 'Replicas of web' in str(refused.data)), (400, True))
        self.assertEqual((added.status_code, imported.data['created'], [each['key'] for each in listed.data['own']]), (201, 1, ['LEVEL', 'SENTRY_DSN']))
        self.assertEqual((shared.status_code, [each['key'] for each in listed.data['shared']]), (201, ['REGION']))
        self.assertEqual(missing.status_code, 404)


class EmptyInfrastructureTests(APITestCase):
    def test_should_make_one_empty_for_a_project_and_list_the_kinds_that_deploy_to_it(self) -> None:
        project = seed_starter_project()
        self.client.force_authenticate(project.user)
        workspace = f'/api/organizations/{project.organization_id}/infrastructures/'

        made = self.client.post(workspace, {'name': 'Production', 'project': str(project.pk)}, format='json')
        DeploySetups().update(project, production_target=made.data['id'])
        listed = self.client.get(workspace)

        self.assertEqual((made.status_code, made.data['nodes'], made.data['project']), (201, [], project.pk))
        production = next(each for each in listed.data if each['id'] == made.data['id'])
        self.assertEqual(
            [{**each, 'id': ''} for each in production['targets']],
            [{'id': '', 'project': str(project.pk), 'project_name': project.name, 'kind': 'production'}],
        )
