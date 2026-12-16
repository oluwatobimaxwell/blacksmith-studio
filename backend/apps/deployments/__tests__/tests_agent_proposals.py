"""Changes the agent proposes: nothing is made until someone who may make every change confirms, and the agent never
puts feature environments on production's servers."""

from __future__ import annotations

from unittest import mock

from django.test import TestCase

from apps.machines.models import Infrastructure
from apps.previews.models import PreviewVariable
from apps.previews.__tests__._factories import seed_starter_project, seed_user
from apps.sprints.models import ProjectSession

from apps.deployments.enums import EnvironmentKind, ProposalState
from apps.deployments.errors import ProposalRefused
from apps.deployments.models import AgentProposal, Deployment
from apps.deployments.services import DeploySetups, DeployTargets
from apps.deployments.services.agent import AgentProposals, ProposalWords
from apps.deployments.__tests__.tests_environments import IN_MEMORY, _online_machine, _serve_staging, _targets
from apps.deployments.__tests__.tests_feature_environments import DNS, WEB, _read_branches_from_a_fake_source


def _propose(project, chat, changes, actor=None):
    return AgentProposals().propose(
        project=project, chat=chat, run=None, actor=actor or project.user, branch='feat/pay', title='', why='To show the branch.',
        changes=changes,
    )


@IN_MEMORY
class AgentProposalTests(TestCase):
    def setUp(self) -> None:
        self.project = seed_starter_project()
        self.machine = _online_machine(self.project)
        _serve_staging(self.project, self.machine)
        DeploySetups().update(self.project, **_targets(self.machine), web_services=WEB)
        self.session = ProjectSession.objects.create(project=self.project, user=self.project.user, branch='feat/pay')
        self.chat = {'session': self.session}
        _read_branches_from_a_fake_source(self)

    def _variable(self, key: str):
        return PreviewVariable.objects.filter(project=self.project, key=key).first()

    def test_should_make_nothing_until_confirmed_then_every_change_in_order(self) -> None:
        proposal = _propose(self.project, self.chat, [{'kind': 'set_variable', 'key': 'API_URL', 'value': 'https://api.example.com'}])

        self.assertEqual(ProposalWords.told(proposal), ('Waiting for the developer to confirm.', 202))
        self.assertIsNone(self._variable('API_URL'))

        AgentProposals().confirm(proposal, self.project.user)

        self.assertEqual(proposal.state, ProposalState.APPLIED)
        self.assertIsNotNone(self._variable('API_URL'))
        self.assertIn('Confirmed and done', ProposalWords.told(proposal)[0])

    def test_should_refuse_to_propose_what_the_person_the_chat_acts_for_may_not_make(self) -> None:
        stranger = seed_user('stranger@example.com')

        with self.assertRaisesMessage(ProposalRefused, 'may not make this change'):
            _propose(self.project, self.chat, [{'kind': 'set_variable', 'key': 'A', 'value': '1'}], actor=stranger)

        self.assertFalse(AgentProposal.objects.exists())

    def test_should_make_nothing_when_whoever_confirms_may_not_make_every_change(self) -> None:
        proposal = _propose(self.project, self.chat, [{'kind': 'set_variable', 'key': 'A', 'value': '1'}])

        with self.assertRaisesMessage(ProposalRefused, 'You may not make every change here'):
            AgentProposals().confirm(proposal, seed_user('stranger@example.com'))

        proposal.refresh_from_db()
        self.assertEqual(proposal.state, ProposalState.WAITING)
        self.assertIsNone(self._variable('A'))

    def test_should_make_a_proposal_once_however_often_it_is_confirmed(self) -> None:
        proposal = _propose(self.project, self.chat, [{'kind': 'set_variable', 'key': 'A', 'value': '1'}])
        AgentProposals().confirm(proposal, self.project.user)

        with self.assertRaisesMessage(ProposalRefused, 'already answered'):
            AgentProposals().confirm(proposal, self.project.user)

    def test_should_let_an_older_waiting_proposal_go_when_the_agent_asks_again(self) -> None:
        first = _propose(self.project, self.chat, [{'kind': 'set_variable', 'key': 'A', 'value': '1'}])
        _propose(self.project, self.chat, [{'kind': 'set_variable', 'key': 'A', 'value': '2'}])

        first.refresh_from_db()
        self.assertEqual(first.state, ProposalState.EXPIRED)

    def test_should_refuse_unknown_changes_and_too_many(self) -> None:
        with self.assertRaisesMessage(ProposalRefused, 'Unknown change'):
            _propose(self.project, self.chat, [{'kind': 'drop_database'}])
        with self.assertRaisesMessage(ProposalRefused, 'at most 20'):
            _propose(self.project, self.chat, [{'kind': 'set_variable', 'key': f'K{n}', 'value': '1'} for n in range(21)])

    def test_should_never_point_feature_environments_at_productions_servers(self) -> None:
        with self.assertRaisesMessage(ProposalRefused, "Those are production's servers"):
            _propose(self.project, self.chat, [{'kind': 'use_server', 'environment': 'Production'}])
        # Staging shares production's servers here, so using staging's is refused too.
        with self.assertRaisesMessage(ProposalRefused, "Those are production's servers"):
            _propose(self.project, self.chat, [{'kind': 'use_server', 'environment': 'Staging'}])

    def test_should_point_feature_environments_at_stagings_own_servers_once_confirmed(self) -> None:
        own = _online_machine(self.project, name='Staging only')
        setup = DeploySetups.of(self.project)
        DeployTargets.point(setup, EnvironmentKind.STAGING, own.infrastructure)
        DeployTargets.point(setup, EnvironmentKind.FEATURE, None)

        proposal = _propose(self.project, self.chat, [{'kind': 'use_server', 'environment': 'Staging'}])
        AgentProposals().confirm(proposal, self.project.user)

        self.assertEqual(proposal.state, ProposalState.APPLIED)
        self.assertEqual(DeploySetups.target(DeploySetups.of(self.project), EnvironmentKind.FEATURE).pk, own.infrastructure_id)

    def test_should_not_use_servers_production_moved_onto_after_it_was_proposed(self) -> None:
        own = _online_machine(self.project, name='Staging only')
        setup = DeploySetups.of(self.project)
        DeployTargets.point(setup, EnvironmentKind.STAGING, own.infrastructure)
        proposal = _propose(self.project, self.chat, [{'kind': 'use_server', 'environment': 'Staging'}])
        DeployTargets.point(setup, EnvironmentKind.PRODUCTION, own.infrastructure)

        AgentProposals().confirm(proposal, self.project.user)

        self.assertEqual(proposal.state, ProposalState.FAILED)
        self.assertIn("production's servers", proposal.result)

    def test_should_not_use_servers_of_another_workspace(self) -> None:
        theirs = _online_machine(seed_starter_project(email='other@example.com'), name='Their box')
        Infrastructure.objects.filter(pk=theirs.infrastructure_id).update(organization=theirs.organization)
        staging = DeployTargets.of(DeploySetups.of(self.project), EnvironmentKind.STAGING)
        type(staging).objects.filter(pk=staging.pk).update(infrastructure=theirs.infrastructure)

        with self.assertRaisesMessage(ProposalRefused, "not this project's to use"):
            _propose(self.project, self.chat, [{'kind': 'use_server', 'environment': 'Staging'}])

    def test_should_deploy_the_branch_once_its_decider_confirms_and_wait_for_the_deploy(self) -> None:
        proposal = _propose(self.project, self.chat, [{'kind': 'deploy_branch'}])

        with mock.patch(DNS):
            AgentProposals().confirm(proposal, self.project.user)

        deployment = Deployment.objects.get(environment__project=self.project, branch='feat/pay')
        self.assertEqual(proposal.deployment, deployment)
        self.assertEqual(ProposalWords.told(proposal)[1], 202)

    def test_should_set_how_feature_environments_build_without_touching_staging_or_production(self) -> None:
        setup = DeploySetups.of(self.project)
        before = {kind: dict(DeployTargets.of(setup, kind).overrides or {}) for kind in (EnvironmentKind.STAGING, EnvironmentKind.PRODUCTION)}

        proposal = _propose(self.project, self.chat, [{'kind': 'build_settings', 'compose_file': 'deploy/compose.yml', 'web_services': [{'service': 'web', 'port': 3000}]}])
        AgentProposals().confirm(proposal, self.project.user)

        setup = DeploySetups.of(self.project)
        feature = DeployTargets.of(setup, EnvironmentKind.FEATURE)
        self.assertEqual(proposal.state, ProposalState.APPLIED)
        self.assertEqual(feature.overrides['compose_file'], 'deploy/compose.yml')
        self.assertEqual(feature.overrides['web_services'], [{'service': 'web', 'port': 3000}])
        self.assertEqual({kind: dict(DeployTargets.of(setup, kind).overrides or {}) for kind in before}, before)

    def test_should_refuse_build_settings_it_cannot_keep(self) -> None:
        with self.assertRaisesMessage(ProposalRefused, 'Give `compose_file`'):
            _propose(self.project, self.chat, [{'kind': 'build_settings'}])
        with self.assertRaises(ProposalRefused):
            _propose(self.project, self.chat, [{'kind': 'build_settings', 'compose_file': '../../etc/passwd'}])
