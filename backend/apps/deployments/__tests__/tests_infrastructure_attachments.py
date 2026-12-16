"""An infrastructure attached to one project as its own: only that project deploys to it, and sharing it again opens it
to the workspace."""

from __future__ import annotations

from rest_framework.test import APITestCase

from apps.machines.models import Infrastructure
from apps.machines.services import Infrastructures
from apps.previews.__tests__._factories import seed_starter_project
from apps.projects.models import Project

from apps.deployments.enums import EnvironmentKind
from apps.deployments.errors import DeployRefused
from apps.deployments.services import DeploySetups, InfrastructureAttachments
from apps.deployments.__tests__.tests_environments import _online_machine


class InfrastructureAttachmentTests(APITestCase):
    def setUp(self) -> None:
        self.project = seed_starter_project()
        self.other = Project.objects.create(organization=self.project.organization, user=self.project.user, name='Other')
        self.shared = _online_machine(self.project, 'Shared box').infrastructure
        self.own = _online_machine(self.project, 'Own box').infrastructure
        self.client.force_authenticate(self.project.user)

    def test_should_offer_a_project_its_own_infrastructure_and_the_shared_ones_but_never_another_projects(self) -> None:
        InfrastructureAttachments.attach(self.own, self.project)

        mine = {each.name for each in Infrastructures.usable(self.project)}
        theirs = {each.name for each in Infrastructures.usable(self.other)}

        self.assertEqual((mine, theirs), ({'Own box', 'Shared box'}, {'Shared box'}))
        with self.assertRaises(DeployRefused):
            DeploySetups().update(self.other, staging_target=self.own.pk)

    def test_should_refuse_to_attach_one_another_project_deploys_any_environment_to(self) -> None:
        DeploySetups().update(self.other, feature_target=self.shared.pk)

        with self.assertRaisesMessage(DeployRefused, 'Other still deploy to it'):
            InfrastructureAttachments.attach(self.shared, self.project)

    def test_should_point_every_kind_of_a_project_with_nowhere_to_deploy_at_its_own(self) -> None:
        InfrastructureAttachments.attach(self.own, self.project)

        setup = DeploySetups.of(self.project)

        self.assertEqual([DeploySetups.target(setup, kind) for kind in EnvironmentKind.deployed()], [self.own] * 3)

    def test_should_keep_the_kinds_a_project_already_points_elsewhere(self) -> None:
        DeploySetups().update(self.project, production_target=self.shared.pk)

        InfrastructureAttachments.attach(self.own, self.project)
        setup = DeploySetups.of(self.project)

        self.assertEqual(
            (DeploySetups.target(setup, EnvironmentKind.PRODUCTION), DeploySetups.target(setup, EnvironmentKind.STAGING)), (self.shared, self.own),
        )

    def test_should_link_a_server_as_an_infrastructure_for_a_project_and_share_it_again(self) -> None:
        org = self.project.organization_id
        linked = self.client.post(f'/api/organizations/{org}/machines/', {'name': 'Project box', 'project': str(self.project.pk)}, format='json')
        infrastructure_id = linked.data['machine']['infrastructure']

        shared = self.client.post(f'/api/organizations/{org}/infrastructures/{infrastructure_id}/attach/', {'project': None}, format='json')

        self.assertEqual((linked.status_code, linked.data['machine']['project_name']), (201, self.project.name))
        self.assertEqual(Infrastructure.objects.get(pk=infrastructure_id).name, 'Project box')
        self.assertEqual((shared.status_code, shared.data['project']), (200, None))

    def test_should_list_and_rename_the_workspaces_infrastructures_with_their_nodes(self) -> None:
        url = f'/api/organizations/{self.project.organization_id}/infrastructures/'

        listing = self.client.get(url)
        renamed = self.client.patch(f'{url}{self.own.pk}/', {'name': 'Production'}, format='json')

        self.assertEqual([(each['name'], each['nodes'][0]['role']) for each in listing.data], [('Shared box', 'manager'), ('Own box', 'manager')])
        self.assertEqual((renamed.status_code, renamed.data['name']), (200, 'Production'))

    def test_should_refuse_a_stranger_the_workspaces_infrastructures(self) -> None:
        stranger = seed_starter_project(email='stranger@example.com').user
        self.client.force_authenticate(stranger)

        answer = self.client.get(f'/api/organizations/{self.project.organization_id}/infrastructures/')

        self.assertEqual(answer.status_code, 403)
