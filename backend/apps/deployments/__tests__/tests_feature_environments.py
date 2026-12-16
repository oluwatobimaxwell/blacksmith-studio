"""A branch deployed on the project's feature environment on request: its own record and address, the feature
target's servers and settings, and a refusal in a sentence that leaves nothing behind."""

from __future__ import annotations

from dataclasses import replace
from unittest import mock

from django.test import TestCase
from rest_framework.test import APITestCase

from apps.github.signals import pull_request_closed
from apps.machines.enums import MachineState
from apps.machines.models import Machine
from apps.machines.services import AgentVersion
from apps.previews.__tests__._factories import seed_starter_project
from apps.projects.models import Project, ProjectMembership, Specialization
from apps.sprints.__tests__.factories import make_sprint, make_task, make_user

from apps.deployments.enums import DeploymentState, DeployTrigger, EnvironmentKind
from apps.deployments.errors import DeployRefused
from apps.deployments.models import Deployment, Environment
from apps.deployments.services import (
    Deployments,
    DeploySetups,
    EnvironmentLabels,
    EnvironmentMoves,
    FeatureEnvironments,
)
from apps.deployments.__tests__.tests_environments import COMMIT, IN_MEMORY, _online_machine, _serve_staging, _targets

WEB = [{'service': 'web', 'port': 3000}]
SOURCE = 'apps.deployments.services.environment_deploys.PreviewSource'
DNS = 'apps.machines.tasks.point_machine_dns.delay'


def _read_branches_from_a_fake_source(test: TestCase) -> None:
    """Every branch has a commit, named for the branch it was asked of."""
    patcher = mock.patch.multiple(
        SOURCE, default_branch=mock.Mock(return_value='main'), commit=mock.Mock(side_effect=lambda ref, branch: replace(COMMIT, branch=branch)),
        link=mock.Mock(return_value='https://codeload.example/a.tar.gz'),
    )
    patcher.start()
    test.addCleanup(patcher.stop)


class BranchLabelTests(TestCase):
    def test_should_keep_a_branchs_label_short_enough_for_a_service_name_and_apart_from_a_similar_one(self) -> None:
        project = seed_starter_project()

        long = EnvironmentLabels.of(project, EnvironmentKind.FEATURE, 'feature/clinic-appointment-booking-calendar')
        similar = EnvironmentLabels.of(project, EnvironmentKind.FEATURE, 'feature/clinic-appointment-booking-reminders')

        self.assertLessEqual(len(long), 31)
        self.assertNotEqual(long, similar)
        self.assertNotIn('/', long)


@IN_MEMORY
class FeatureDeployTests(TestCase):
    def setUp(self) -> None:
        self.project = seed_starter_project()
        self.machine = _online_machine(self.project)
        _serve_staging(self.project, self.machine)
        _read_branches_from_a_fake_source(self)

    def test_should_deploy_a_branch_on_a_record_of_its_own_at_its_own_address(self) -> None:
        DeploySetups().update(self.project, **_targets(self.machine), web_services=WEB)

        with mock.patch(DNS):
            deployment = FeatureEnvironments.deploy(self.project, 'feat/pay', user=self.project.user)

        environment = FeatureEnvironments.for_branch(self.project, 'feat/pay')
        self.assertEqual((environment.kind, deployment.environment, deployment.branch), (EnvironmentKind.FEATURE, environment, 'feat/pay'))
        self.assertTrue(deployment.addresses[0]['host'].startswith(f'{environment.label}.'))

    def test_should_refuse_in_a_sentence_and_leave_no_record_when_the_feature_target_has_no_servers(self) -> None:
        with self.assertRaisesMessage(DeployRefused, 'Pick where feature environments deploy'):
            FeatureEnvironments.deploy(self.project, 'feat/pay')

        self.assertFalse(Environment.objects.filter(project=self.project, kind=EnvironmentKind.FEATURE).exists())

    def test_should_keep_the_record_of_a_branch_already_deployed_when_a_later_deploy_is_refused(self) -> None:
        DeploySetups().update(self.project, **_targets(self.machine), web_services=WEB)
        with mock.patch(DNS):
            FeatureEnvironments.deploy(self.project, 'feat/pay')

        with self.assertRaisesMessage(DeployRefused, 'deploying now'):
            FeatureEnvironments.deploy(self.project, 'feat/pay')

        self.assertEqual(Environment.objects.filter(project=self.project, kind=EnvironmentKind.FEATURE).count(), 1)

    def test_should_ask_for_a_branch_before_deploying(self) -> None:
        with self.assertRaisesMessage(DeployRefused, 'Push this work to its branch first'):
            FeatureEnvironments.deploy(self.project, '')


@IN_MEMORY
class FeatureDeployApiTests(APITestCase):
    def setUp(self) -> None:
        self.project = seed_starter_project()
        machine = _online_machine(self.project)
        DeploySetups().update(self.project, **_targets(machine), web_services=WEB)
        _serve_staging(self.project, machine)
        self.owner = make_user('owner@example.com')
        self.mate = make_user('mate@example.com')
        for user in (self.owner, self.mate):
            ProjectMembership.objects.create(project=self.project, user=user, specialization=Specialization.BACKEND)
        self.task = make_task(make_sprint(self.project), assignee_user=self.owner)
        self.task.github_branch = 'feat/pay'
        self.task.save(update_fields=['github_branch'])
        _read_branches_from_a_fake_source(self)

    def _deploy(self, user, branch: str = 'feat/pay'):
        self.client.force_authenticate(user)
        with mock.patch(DNS):
            return self.client.post(f'/api/deployments/{self.project.pk}/branches/deploy/', {'branch': branch}, format='json')

    def test_should_let_the_owner_of_a_ticket_on_the_branch_deploy_it(self) -> None:
        answered = self._deploy(self.owner)

        self.assertEqual((answered.status_code, answered.data['branch']), (201, 'feat/pay'))

    def test_should_refuse_a_member_who_owns_no_work_on_the_branch_and_does_not_manage_the_project(self) -> None:
        self.assertEqual(self._deploy(self.mate).status_code, 403)
        self.assertEqual(self._deploy(self.owner, branch='feat/someone-elses').status_code, 403)

    def test_should_let_a_manager_deploy_any_branch(self) -> None:
        self.assertEqual(self._deploy(self.project.user, branch='feat/someone-elses').status_code, 201)

    def test_should_say_why_when_no_branch_is_given(self) -> None:
        answered = self._deploy(self.project.user, branch='')

        self.assertEqual((answered.status_code, answered.data['detail']), (400, FeatureEnvironments.NO_BRANCH))

    def test_should_tell_each_person_whether_they_may_deploy_a_branch(self) -> None:
        def may(user, branch: str) -> bool:
            self.client.force_authenticate(user)
            return self.client.get(f'/api/deployments/{self.project.pk}/branches/', {'branch': branch}).data['can_deploy']

        self.assertEqual([may(self.owner, 'feat/pay'), may(self.mate, 'feat/pay'), may(self.project.user, 'feat/other')], [True, False, True])


@IN_MEMORY
class BranchLifecycleTests(TestCase):
    """Once on the feature environment: deployed again on each push to its branch, taken down with its data when its
    pull request closes or by hand, and opened again by a later deploy."""

    def setUp(self) -> None:
        self.project = seed_starter_project()
        Project.objects.filter(pk=self.project.pk).update(repo_full_name='acme/shop')
        self.project.refresh_from_db()
        self.machine = _online_machine(self.project)
        DeploySetups().update(self.project, **_targets(self.machine), web_services=WEB)
        _serve_staging(self.project, self.machine)
        _read_branches_from_a_fake_source(self)
        self.layer = mock.Mock(group_send=mock.AsyncMock())
        patcher = mock.patch('apps.machines.services.agent_channel.get_channel_layer', return_value=self.layer)
        patcher.start()
        self.addCleanup(patcher.stop)
        with mock.patch(DNS):
            self.first = FeatureEnvironments.deploy(self.project, 'feat/pay')
        Deployment.objects.filter(pk=self.first.pk).update(state=DeploymentState.SUCCEEDED)
        self.environment = FeatureEnvironments.for_branch(self.project, 'feat/pay')

    def _sent(self) -> list[dict]:
        return [call.args[1] for call in self.layer.group_send.await_args_list]

    def test_should_take_a_branch_down_with_its_data_and_serve_nothing_after(self) -> None:
        with self.captureOnCommitCallbacks(execute=True):
            FeatureEnvironments.take_down(self.environment)

        self.environment.refresh_from_db()
        self.assertIsNotNone(self.environment.taken_down_at)
        self.assertIsNone(Deployments.served(self.environment))
        self.assertIn({'type': 'machine.environment_remove', 'name': self.environment.label, 'purge': True}, self._sent())

    def test_should_refuse_a_take_down_a_server_with_an_older_runner_could_not_finish(self) -> None:
        Machine.objects.filter(pk=self.machine.pk).update(facts={'agent': str(AgentVersion.PURGES_ENVIRONMENTS_FROM - 1)})

        with self.assertRaisesMessage(DeployRefused, 'runs an older runner'):
            FeatureEnvironments.take_down(self.environment)

    def test_should_keep_a_take_down_for_a_server_offline_until_it_connects(self) -> None:
        Machine.objects.filter(pk=self.machine.pk).update(state=MachineState.OFFLINE)

        FeatureEnvironments.take_down(self.environment)

        self.assertEqual(EnvironmentMoves.pending(self.machine.pk), [{'name': self.environment.label, 'purge': True}])

    def test_should_open_a_taken_down_branch_again_on_its_next_deploy(self) -> None:
        FeatureEnvironments.take_down(self.environment)

        with mock.patch(DNS):
            FeatureEnvironments.deploy(self.project, 'feat/pay')

        self.environment.refresh_from_db()
        self.assertIsNone(self.environment.taken_down_at)

    def test_should_deploy_a_branch_again_on_each_push_and_leave_one_taken_down(self) -> None:
        with mock.patch(DNS):
            FeatureEnvironments.on_push('Acme/Shop', 'feat/pay')
        self.assertEqual(Deployment.objects.filter(environment=self.environment, trigger=DeployTrigger.PUSH).count(), 1)

        Deployment.objects.filter(environment=self.environment).update(state=DeploymentState.SUCCEEDED)
        FeatureEnvironments.take_down(self.environment)
        with mock.patch(DNS):
            FeatureEnvironments.on_push('acme/shop', 'feat/pay')
        self.assertEqual(Deployment.objects.filter(environment=self.environment, trigger=DeployTrigger.PUSH).count(), 1)

    def test_should_take_the_branch_down_when_its_pull_request_closes(self) -> None:
        pull_request_closed.send(sender=None, repo_full_name='acme/shop', head_branch='feat/pay')

        self.environment.refresh_from_db()
        self.assertIsNotNone(self.environment.taken_down_at)


@IN_MEMORY
class TakeDownApiTests(APITestCase):
    def test_should_take_a_branch_down_for_a_manager_and_say_when_it_is_not_deployed(self) -> None:
        project = seed_starter_project()
        machine = _online_machine(project)
        DeploySetups().update(project, **_targets(machine), web_services=WEB)
        _serve_staging(project, machine)
        _read_branches_from_a_fake_source(self)
        with mock.patch(DNS), mock.patch('apps.machines.services.agent_channel.get_channel_layer', return_value=mock.Mock(group_send=mock.AsyncMock())):
            FeatureEnvironments.deploy(project, 'feat/pay')
            self.client.force_authenticate(project.user)
            url = f'/api/deployments/{project.pk}/branches/take-down/'

            taken = self.client.post(url, {'branch': 'feat/pay'}, format='json')
            again = self.client.post(url, {'branch': 'feat/pay'}, format='json')

        self.assertEqual((taken.status_code, taken.data['taken_down_at'] is not None), (200, True))
        self.assertEqual((again.status_code, again.data['detail']), (400, FeatureEnvironments.NOT_DEPLOYED))


@IN_MEMORY
class NoWebServicesTests(TestCase):
    def test_should_deploy_a_branch_that_serves_nothing_on_the_web_with_no_address(self) -> None:
        project = seed_starter_project()
        machine = _online_machine(project)
        DeploySetups().update(project, **_targets(machine))
        _serve_staging(project, machine)
        _read_branches_from_a_fake_source(self)

        with mock.patch(DNS):
            deployment = FeatureEnvironments.deploy(project, 'feat/worker')

        self.assertEqual((deployment.state, deployment.addresses), ('running', []))
