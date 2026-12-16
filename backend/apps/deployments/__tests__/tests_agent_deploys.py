"""The agent deploying a chat's branch, watching deploys and reading servers: only its own project's, on its own
workspace's servers, for someone who may decide about the branch."""

from __future__ import annotations

from unittest import mock

from django.test import TestCase

from apps.machines.enums import MachineState
from apps.machines.models import Infrastructure, Machine
from apps.projects.models import Project
from apps.previews.__tests__._factories import seed_starter_project, seed_user

from apps.deployments.enums import DeploymentState, DeployTrigger, EnvironmentKind
from apps.deployments.errors import DeployRefused
from apps.deployments.models import Deployment, DeployTarget, Environment
from apps.deployments.services import DeploySetups, DeployTargets, Environments
from apps.deployments.services.agent import AgentDeploys, PreviewCheck, ServerHealth, ServerScope
from apps.deployments.__tests__.tests_environments import IN_MEMORY, _online_machine, _serve_staging, _targets
from apps.deployments.__tests__.tests_feature_environments import DNS, WEB, _read_branches_from_a_fake_source

PROBE = 'apps.deployments.services.agent.preview_check.DeploymentProbe'


@IN_MEMORY
class AgentDeployTests(TestCase):
    def setUp(self) -> None:
        self.project = seed_starter_project()
        self.machine = _online_machine(self.project)
        _serve_staging(self.project, self.machine)
        _read_branches_from_a_fake_source(self)

    def test_should_deploy_the_chats_branch_as_the_agent_for_whoever_may_decide_about_it(self) -> None:
        DeploySetups().update(self.project, **_targets(self.machine), web_services=WEB)

        with mock.patch(DNS):
            deployment = AgentDeploys(self.project, self.project.user, 'feat/pay').deploy()

        self.assertEqual((deployment.branch, deployment.trigger, deployment.started_by), ('feat/pay', DeployTrigger.AGENT, self.project.user))

    def test_should_refuse_someone_who_may_not_decide_about_the_branch_and_leave_no_record(self) -> None:
        DeploySetups().update(self.project, **_targets(self.machine), web_services=WEB)
        stranger = seed_user('stranger@example.com')

        with self.assertRaisesMessage(DeployRefused, "Only the owner of this branch's work"):
            AgentDeploys(self.project, stranger, 'feat/pay').deploy()

        self.assertFalse(Environment.objects.filter(project=self.project, kind=EnvironmentKind.FEATURE).exists())

    def test_should_refuse_with_no_one_to_act_for_or_no_branch(self) -> None:
        with self.assertRaisesMessage(DeployRefused, 'acts for no one'):
            AgentDeploys(self.project, None, 'feat/pay').deploy()
        with self.assertRaisesMessage(DeployRefused, 'Push this work to its branch first'):
            AgentDeploys(self.project, self.project.user, '').deploy()

    def test_should_never_deploy_to_servers_of_another_workspace(self) -> None:
        other = seed_starter_project(email='other@example.com')
        theirs = _online_machine(other, name='Their box')
        DeploySetups().update(self.project, **_targets(self.machine), web_services=WEB)
        # Pointed there behind the settings' back, as a bug or a bad row could leave it.
        DeployTarget.objects.filter(pk=DeployTargets.of(DeploySetups.of(self.project), EnvironmentKind.FEATURE).pk).update(infrastructure=theirs.infrastructure)

        with self.assertRaisesMessage(DeployRefused, "not this project's to use"):
            AgentDeploys(self.project, self.project.user, 'feat/pay').deploy()

        self.assertFalse(Environment.objects.filter(project=self.project, kind=EnvironmentKind.FEATURE).exists())

    def test_should_never_deploy_to_an_infrastructure_a_server_of_another_workspace_has_joined(self) -> None:
        DeploySetups().update(self.project, **_targets(self.machine), web_services=WEB)
        intruder = _online_machine(seed_starter_project(email='intruder@example.com'), name='Intruder')
        Machine.objects.filter(pk=intruder.pk).update(infrastructure=self.machine.infrastructure)

        with self.assertRaisesMessage(DeployRefused, "not this project's to use"):
            AgentDeploys(self.project, self.project.user, 'feat/pay').deploy()

    def test_should_refuse_with_no_server_for_feature_environments(self) -> None:
        with self.assertRaisesMessage(DeployRefused, 'No server is set for feature environments'):
            AgentDeploys(self.project, self.project.user, 'feat/pay').deploy()

    def test_should_find_only_this_projects_deploys(self) -> None:
        other = seed_starter_project(email='other@example.com')
        theirs = Deployment.objects.create(environment=Environments.staging(other), name='x', compose_file='compose.yml')
        ours = Deployment.objects.filter(environment__project=self.project).first()
        deploys = AgentDeploys(self.project, self.project.user, 'feat/pay')

        self.assertEqual(deploys.find(str(ours.pk)), ours)
        self.assertIsNone(deploys.find(str(theirs.pk)))
        self.assertIsNone(deploys.find('not-an-id'))

    def test_should_say_where_a_failed_deploy_stopped_why_and_its_last_lines(self) -> None:
        failed = Deployment.objects.create(
            environment=Environments.staging(self.project), name='x', compose_file='compose.yml', state=DeploymentState.FAILED,
            stage='build', stage_service='web', error='npm ci exited 1', log='step 1\nnpm ERR! missing script: build',
        )

        told = AgentDeploys.told(failed)

        self.assertIn('failed while it was at build (web). Why: npm ci exited 1', told)
        self.assertIn('npm ERR! missing script: build', told)


class ServerScopeTests(TestCase):
    def test_should_list_only_the_projects_own_servers_with_what_deploys_there(self) -> None:
        project = seed_starter_project()
        machine = _online_machine(project)
        _online_machine(seed_starter_project(email='other@example.com'), name='Their box')
        DeploySetups().update(project, **_targets(machine))

        servers = ServerScope(project).servers()

        self.assertEqual([(each.pk, kinds) for each, kinds in servers], [(machine.pk, ['Production', 'Staging', 'Feature'])])


    def test_should_not_use_a_server_another_project_of_the_workspace_keeps_for_itself(self) -> None:
        project = seed_starter_project()
        machine = _online_machine(project)
        DeploySetups().update(project, **_targets(machine))
        sibling = Project.objects.create(user=project.user, organization=project.organization, name='Sibling')
        Infrastructure.objects.filter(pk=machine.infrastructure_id).update(project=sibling)

        self.assertEqual(ServerScope(project).servers(), [])
        with self.assertRaisesMessage(DeployRefused, "not this project's to use"):
            ServerScope(project).require_feature()


class ServerHealthTests(TestCase):
    def test_should_name_each_problem_plainly(self) -> None:
        project = seed_starter_project()
        machine = _online_machine(project)
        Machine.objects.filter(pk=machine.pk).update(
            state=MachineState.OFFLINE,
            usage={'disk_free_bytes': 1 * 1024 ** 3, 'disk_total_bytes': 40 * 1024 ** 3},
            containers=[{'name': 'web-1', 'service': 'web', 'state': 'restarting', 'health': ''}],
        )
        machine.refresh_from_db()

        problems = ServerHealth(machine, ['Feature']).problems()

        self.assertIn('offline: its runner is not connected', problems)
        self.assertIn('disk almost full: 1.0 GB free of 40 GB', problems)
        self.assertIn('1 container not running well: web (restarting)', problems)

    def test_should_say_when_nothing_is_wrong(self) -> None:
        machine = _online_machine(seed_starter_project())

        self.assertIn('no problems seen', ServerHealth(machine, ['Staging']).words())


class PreviewCheckTests(TestCase):
    def test_should_check_the_projects_own_test_environment_and_name_the_header_that_refuses_the_frame(self) -> None:
        project = seed_starter_project()
        project.test_environment_url = 'https://staging.example.com'
        project.save()
        answer = mock.Mock(status=200, reason='', headers={'x-frame-options': 'DENY'})

        with mock.patch(PROBE) as probe:
            probe.return_value.check.return_value = answer
            text, status = PreviewCheck(project, '', is_ticket=False).words()

        probe.return_value.check.assert_called_once_with('https://staging.example.com')
        self.assertEqual(status, 200)
        self.assertIn('refuses to be shown in the studio', text)
        self.assertIn('x-frame-options: DENY', text)

    def test_should_say_a_ticket_has_no_site_before_its_branch_deploys(self) -> None:
        text, status = PreviewCheck(seed_starter_project(), 'feat/pay', is_ticket=True).words()

        self.assertEqual(status, 409)
        self.assertIn('not on a feature environment yet', text)
