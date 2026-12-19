"""Adding an app in steps: reviewing an uploaded bundle before anything is added, then adding it with the grant and
projects the admin approved."""

from __future__ import annotations

from apps.uploads.enums import UploadState

from apps.studio_apps.models import AppInstallation, InstallationStatus, ProjectSelection
from apps.studio_apps.__tests__._app_upload_test_case import AppUploadTestCase
from apps.studio_apps.__tests__._bundles import PERMISSIONS, bundle_zip, manifest


class AppInstallerTests(AppUploadTestCase):
    def _review(self, data: bytes):
        upload = self._upload(data)
        response = self.client.post(
            f'/api/organizations/{self.workspace.pk}/apps/bundles/review/', {'upload': str(upload.pk)}, format='json'
        )
        return upload, response

    def test_should_show_what_a_bundle_adds_and_asks_for_without_adding_it(self) -> None:
        upload, response = self._review(bundle_zip(manifest(permissions=PERMISSIONS)))

        self.assertEqual(response.status_code, 200, response.content)
        self.assertEqual((response.data['id'], response.data['version']), ('acme.roadmap', '1.0.0'))
        self.assertEqual(response.data['connect'], ['api.acme.dev'])
        self.assertIsNone(response.data['installed'])
        self.assertEqual(
            [
                (each['scope'], each['is_optional'], each['is_new'], each['is_granted'])
                for each in response.data['permissions']
            ],
            [('tickets:read', False, False, False), ('artifacts:change', True, False, False)],
        )
        upload.refresh_from_db()
        self.assertNotEqual(upload.state, UploadState.ATTACHED)
        self.assertFalse(AppInstallation.objects.filter(app__key='acme.roadmap').exists())

    def test_should_mark_what_an_update_newly_asks_for(self) -> None:
        self._publish(bundle_zip(manifest(permissions={'required': PERMISSIONS['required']})))

        _, response = self._review(bundle_zip(manifest(version='1.1.0', permissions=PERMISSIONS)))

        self.assertEqual(response.data['installed']['version'], '1.0.0')
        self.assertEqual(
            {each['scope']: (each['is_new'], each['is_granted']) for each in response.data['permissions']},
            {'tickets:read': (False, True), 'artifacts:change': (True, False)},
        )

    def test_should_refuse_to_review_a_version_already_uploaded(self) -> None:
        self._publish(bundle_zip())

        _, response = self._review(bundle_zip())

        self.assertEqual(response.status_code, 400)
        self.assertIn('Roadmap 1.0.0 is already uploaded', response.data['detail'])

    def test_should_add_it_with_the_required_permissions_and_the_optional_ones_chosen(self) -> None:
        response = self._publish(bundle_zip(manifest(permissions=PERMISSIONS)), optional=['artifacts:change'])

        self.assertEqual(response.status_code, 201, response.content)
        self.assertEqual(response.data['granted'], ['artifacts:change', 'tickets:read'])
        self.assertEqual(
            [each['scope'] for each in response.data['outside']['permissions']], ['tickets:read', 'artifacts:change']
        )

    def test_should_refuse_an_optional_permission_the_app_does_not_ask_for(self) -> None:
        response = self._publish(bundle_zip(manifest(permissions=PERMISSIONS)), optional=['code:read'])

        self.assertEqual(response.status_code, 400)
        self.assertFalse(AppInstallation.objects.filter(app__key='acme.roadmap').exists())

    def test_should_put_it_on_for_the_projects_chosen(self) -> None:
        project = self._project()

        response = self._publish(bundle_zip(), project_selection=ProjectSelection.SELECTED, projects=[str(project.pk)])

        self.assertEqual(response.data['project_selection'], ProjectSelection.SELECTED)
        self.assertEqual(response.data['projects'], [str(project.pk)])

    def test_should_keep_an_updated_apps_projects_when_none_are_chosen(self) -> None:
        project = self._project()
        self._publish(bundle_zip(), project_selection=ProjectSelection.SELECTED, projects=[str(project.pk)])

        response = self._publish(bundle_zip(manifest(version='1.1.0')))

        self.assertEqual(response.data['project_selection'], ProjectSelection.SELECTED)
        installation = AppInstallation.objects.get(app__key='acme.roadmap')
        self.assertEqual((installation.status, installation.version.version), (InstallationStatus.ACTIVE, '1.1.0'))
