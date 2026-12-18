"""Which apps a workspace has, and what someone who can manage its apps may change about them."""

from __future__ import annotations

from rest_framework.test import APITestCase

from apps.organizations.__tests__.factories import make_manager, make_user, make_workspace
from apps.organizations.enums import ManagerRole, OrganizationKind
from apps.sprints.services.__tests__._factories import seed_project

from apps.projects.models.enums.document_format import DocumentFormat
from apps.studio_apps.models import App, AppInstallation, BuiltInApp, InstallationStatus, ProjectSelection
from apps.studio_apps.services import BuiltInInstallations


class BuiltInInstallationsTests(APITestCase):
    def test_should_install_every_built_in_in_a_new_team_workspace_on_for_every_project(self) -> None:
        workspace = make_workspace(OrganizationKind.TEAM)

        installations = AppInstallation.objects.filter(organization=workspace)
        self.assertEqual(sorted(each.app.key for each in installations), sorted(BuiltInApp.values))
        self.assertEqual({(each.status, each.project_selection) for each in installations}, {('active', 'all')})

    def test_should_have_an_app_for_every_artifact_type_but_an_uploaded_file(self) -> None:
        formats = set(DocumentFormat.values) - {DocumentFormat.FILE}

        self.assertTrue(all(f'studio.{each.replace("_", "-")}' in BuiltInApp.values for each in formats))

    def test_should_give_every_new_built_in_an_origin_label_of_its_own(self) -> None:
        App.objects.filter(is_built_in=True).delete()

        make_workspace(OrganizationKind.TEAM)

        labels = list(App.objects.filter(is_built_in=True).values_list('origin_label', flat=True))
        self.assertEqual(len(labels), len(BuiltInApp.values))
        self.assertEqual(len(set(labels)), len(labels))
        self.assertNotIn('', labels)

    def test_should_install_nothing_in_a_workspace_without_the_studio(self) -> None:
        workspace = make_workspace(OrganizationKind.SCHOOL)

        self.assertFalse(AppInstallation.objects.filter(organization=workspace).exists())

    def test_should_change_nothing_when_installed_again(self) -> None:
        workspace = make_workspace(OrganizationKind.TEAM)

        BuiltInInstallations().install(workspace)

        self.assertEqual(AppInstallation.objects.filter(organization=workspace).count(), 18)


class AppInstallationViewTests(APITestCase):
    def setUp(self) -> None:
        self.workspace = make_workspace(OrganizationKind.TEAM)
        self.admin = make_user('admin@example.com')
        make_manager(self.workspace, user=self.admin, role=ManagerRole.ADMIN)
        self.project = self._project(self.workspace, 'Lendkit')
        self.outside = AppInstallation.objects.create(
            organization=self.workspace, app=App.objects.create(key='acme.roadmap')
        )
        self.url = f'/api/organizations/{self.workspace.pk}/apps/'
        self.client.force_authenticate(self.admin)

    def _project(self, workspace, name):
        project = seed_project(make_user(f'{name.lower()}@example.com'), name=name)
        project.organization = workspace
        project.save(update_fields=['organization'])
        return project

    def _built_in(self) -> AppInstallation:
        return AppInstallation.objects.get(organization=self.workspace, app__key=BuiltInApp.TICKETS)

    def test_should_list_the_workspace_apps_to_a_manager(self) -> None:
        answer = self.client.get(self.url)

        self.assertEqual(answer.status_code, 200)
        self.assertEqual(len(answer.data), 19)
        tickets = next(each for each in answer.data if each['app'] == BuiltInApp.TICKETS)
        self.assertEqual((tickets['built_in'], tickets['status']), (BuiltInApp.TICKETS, 'active'))

    def test_should_refuse_someone_who_does_not_manage_the_workspace(self) -> None:
        self.client.force_authenticate(make_user('stranger@example.com'))

        self.assertEqual(self.client.get(self.url).status_code, 403)

    def test_should_let_only_owners_and_admins_change_an_app(self) -> None:
        billing = make_user('billing@example.com')
        make_manager(self.workspace, user=billing, role=ManagerRole.BILLING)
        self.client.force_authenticate(billing)

        answer = self.client.patch(f'{self.url}{self.outside.pk}/', {'status': 'suspended'}, format='json')

        self.assertEqual(answer.status_code, 403)

    def test_should_keep_a_built_in_on_for_every_project(self) -> None:
        url = f'{self.url}{self._built_in().pk}/'

        for change in ({'status': 'suspended'}, {'project_selection': 'selected', 'projects': [str(self.project.pk)]}):
            with self.subTest(change=change):
                answer = self.client.patch(url, change, format='json')
                self.assertEqual(answer.status_code, 400)
                self.assertEqual(answer.data['detail'], 'Built-in apps are always on, for every project.')
        self.assertEqual(self.client.delete(url).status_code, 400)
        self.assertEqual(self._built_in().status, InstallationStatus.ACTIVE)

    def test_should_put_an_outside_app_on_for_chosen_projects_only(self) -> None:
        body = {'project_selection': 'selected', 'projects': [str(self.project.pk)]}

        answer = self.client.patch(f'{self.url}{self.outside.pk}/', body, format='json')

        self.assertEqual(answer.status_code, 200)
        self.assertEqual(
            (answer.data['project_selection'], answer.data['projects']), ('selected', [str(self.project.pk)])
        )

    def test_should_refuse_a_project_of_another_workspace(self) -> None:
        elsewhere = self._project(
            make_workspace(OrganizationKind.TEAM, owner=make_user('elsewhere@example.com'), name='Elsewhere'), 'Other'
        )
        body = {'project_selection': 'selected', 'projects': [str(elsewhere.pk)]}

        answer = self.client.patch(f'{self.url}{self.outside.pk}/', body, format='json')

        self.assertEqual(answer.status_code, 400)
        self.assertEqual(answer.data['detail'], "Only this workspace's projects can be chosen.")

    def test_should_put_an_outside_app_back_on_every_project(self) -> None:
        self.client.patch(
            f'{self.url}{self.outside.pk}/',
            {'project_selection': 'selected', 'projects': [str(self.project.pk)]},
            format='json',
        )

        answer = self.client.patch(f'{self.url}{self.outside.pk}/', {'project_selection': 'all'}, format='json')

        self.assertEqual((answer.data['project_selection'], answer.data['projects']), (ProjectSelection.ALL, []))

    def test_should_suspend_and_resume_an_outside_app(self) -> None:
        url = f'{self.url}{self.outside.pk}/'

        self.assertEqual(self.client.patch(url, {'status': 'suspended'}, format='json').data['status'], 'suspended')
        self.assertEqual(self.client.patch(url, {'status': 'active'}, format='json').data['status'], 'active')

    def test_should_remove_an_outside_app_and_keep_its_installation_out_of_the_list(self) -> None:
        self.assertEqual(self.client.delete(f'{self.url}{self.outside.pk}/').status_code, 204)

        self.outside.refresh_from_db()
        self.assertEqual(self.outside.status, InstallationStatus.REMOVED)
        self.assertIsNotNone(self.outside.removed_at)
        self.assertNotIn('acme.roadmap', [each['app'] for each in self.client.get(self.url).data])
