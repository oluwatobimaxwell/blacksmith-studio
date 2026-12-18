"""Uploading an outside app into a workspace, the projects that get its tab, and its screens on its own origin."""

from __future__ import annotations

from datetime import timedelta
from unittest.mock import patch

from django.core.files.base import ContentFile
from django.core.files.storage import default_storage
from django.test import override_settings
from django.utils import timezone
from rest_framework.test import APITestCase

from apps.organizations.__tests__.factories import make_manager, make_user, make_workspace
from apps.organizations.enums import ManagerRole, OrganizationKind
from apps.sprints.services.__tests__._factories import seed_project
from apps.uploads.enums import UploadPurpose
from apps.uploads.models import Upload
from apps.uploads.services.upload_attach import UploadAttach
from apps.uploads.__tests__.fakes import FakeBucket

from apps.users.serializers._utils import user_display_name

from apps.studio_apps.models import App, AppInstallation, InstallationStatus, ReviewStatus
from apps.studio_apps.upload_owners import _app_manager
from apps.studio_apps.__tests__._bundles import bundle_zip, manifest

STORAGE = {
    'default': {'BACKEND': 'django.core.files.storage.InMemoryStorage'},
    'staticfiles': {'BACKEND': 'django.contrib.staticfiles.storage.StaticFilesStorage'},
}


@override_settings(APPS_DOMAIN='apps.test', STORAGES=STORAGE, ALLOWED_HOSTS=['testserver', '.apps.test'])
class OutsideAppTests(APITestCase):
    def setUp(self) -> None:
        self.workspace = make_workspace(OrganizationKind.TEAM)
        self.admin = make_user('admin@example.com')
        make_manager(self.workspace, user=self.admin, role=ManagerRole.ADMIN)
        self.client.force_authenticate(self.admin)
        self.bucket = FakeBucket()
        patcher = patch(
            'apps.studio_apps.services.bundle_publisher.UploadAttach', return_value=UploadAttach(bucket=self.bucket)
        )
        patcher.start()
        self.addCleanup(patcher.stop)
        patcher = patch('apps.studio_apps.services.app_hosting.Bucket.configured', return_value=True)
        patcher.start()
        self.addCleanup(patcher.stop)

    def _upload(self, data: bytes, *, workspace=None, user=None) -> Upload:
        workspace = workspace or self.workspace
        upload = Upload.objects.create(
            user=user or self.admin,
            purpose=UploadPurpose.APP_BUNDLE,
            owner_id=str(workspace.pk),
            key=f'app_bundle/workspace-{workspace.pk}/{len(data)}-{timezone.now().timestamp()}/bundle.zip',
            name='bundle.zip',
            content_type='application/zip',
            size=len(data),
            expires_at=timezone.now() + timedelta(days=1),
        )
        default_storage.save(upload.key, ContentFile(data))
        self.bucket.arrive(upload.key, size=len(data), content_type='application/zip')
        return upload

    def _publish(self, data: bytes, *, workspace=None, user=None):
        workspace = workspace or self.workspace
        upload = self._upload(data, workspace=workspace, user=user)
        return self.client.post(
            f'/api/organizations/{workspace.pk}/apps/bundles/', {'upload': str(upload.pk)}, format='json'
        )

    def _project(self):
        project = seed_project(make_user('member@example.com'))
        project.organization = self.workspace
        project.save(update_fields=['organization'])
        return project

    def test_should_install_an_uploaded_app_in_the_workspace_not_reviewed(self) -> None:
        answer = self._publish(bundle_zip())

        self.assertEqual(answer.status_code, 201, answer.data)
        app = App.objects.get(key='acme.roadmap')
        self.assertEqual((app.publisher, app.is_built_in, app.name), (self.workspace, False, 'Roadmap'))
        outside = answer.data['outside']
        self.assertEqual((outside['version'], outside['is_reviewed']), ('1.0.0', False))
        self.assertEqual(outside['screen_url'], f'https://{app.origin_label}.apps.test/1.0.0/index.html')
        self.assertEqual(app.versions.get().review_status, ReviewStatus.NOT_REVIEWED)

    def test_should_show_how_an_app_presents_itself_and_who_added_it(self) -> None:
        profile = {
            'description': 'Plan the quarter beside the code.',
            'releaseNotes': 'Faster with big projects.',
            'author': {'name': 'Acme Tools', 'url': 'https://acme.dev', 'logo': 'ui/media/logo.png'},
            'logo': 'ui/media/logo.png',
            'screenshots': [{'path': 'ui/media/timeline.png', 'caption': 'The quarter'}],
            'category': 'Planning',
            'license': 'MIT',
            'links': {'support': 'https://acme.dev/help', 'terms': 'https://acme.dev/terms'},
        }
        files = {'ui/index.html': '<h1>Roadmap</h1>', 'ui/media/logo.png': 'png', 'ui/media/timeline.png': 'png'}

        answer = self._publish(bundle_zip(manifest(**profile), files))

        self.assertEqual(answer.status_code, 201, answer.data)
        origin = f'https://{App.objects.get(key="acme.roadmap").origin_label}.apps.test/1.0.0'
        outside = answer.data['outside']
        self.assertEqual(outside['profile']['author_name'], 'Acme Tools')
        self.assertEqual(outside['profile']['logo_url'], f'{origin}/media/logo.png')
        self.assertEqual(outside['profile']['author_logo_url'], f'{origin}/media/logo.png')
        self.assertEqual(
            outside['profile']['screenshots'], [{'url': f'{origin}/media/timeline.png', 'caption': 'The quarter'}]
        )
        self.assertEqual((outside['profile']['website'], outside['profile']['support']), ('', 'https://acme.dev/help'))
        self.assertEqual(
            (outside['size'], outside['connect'], outside['studio_api']), (22, ['api.acme.dev'], '2026-12')
        )
        self.assertEqual(outside['profile']['terms'], 'https://acme.dev/terms')
        self.assertEqual((outside['tools'], outside['skills']), ([], []))
        self.assertEqual(answer.data['added_by'], user_display_name(self.admin))
        self.assertEqual([entry['version'] for entry in answer.data['versions']], ['1.0.0'])

    def test_should_list_every_version_uploaded_newest_first(self) -> None:
        self._publish(bundle_zip())
        self._publish(bundle_zip(manifest(version='1.1.0')))

        answer = self.client.get(f'/api/organizations/{self.workspace.pk}/apps/')

        [roadmap] = [each for each in answer.data if each['app'] == 'acme.roadmap']
        self.assertEqual([entry['version'] for entry in roadmap['versions']], ['1.1.0', '1.0.0'])
        [tickets] = [each for each in answer.data if each['app'] == 'studio.tickets']
        self.assertEqual((tickets['versions'], tickets['added_by']), ([], ''))

    def test_should_move_the_workspace_onto_a_new_version(self) -> None:
        self._publish(bundle_zip())

        answer = self._publish(bundle_zip(manifest(version='1.1.0')))

        self.assertEqual(answer.data['outside']['version'], '1.1.0')
        self.assertEqual(AppInstallation.objects.get(app__key='acme.roadmap').version.version, '1.1.0')

    def test_should_refuse_a_version_already_uploaded(self) -> None:
        self._publish(bundle_zip())

        answer = self._publish(bundle_zip())

        self.assertEqual(answer.data['detail'], 'Roadmap 1.0.0 is already uploaded. Give this one a new version.')

    def test_should_keep_an_app_id_to_the_workspace_that_uploaded_it(self) -> None:
        self._publish(bundle_zip())
        other = make_workspace(OrganizationKind.TEAM, owner=make_user('other@example.com'), name='Other')
        self.client.force_authenticate(other.created_by)

        answer = self._publish(bundle_zip(manifest(version='2.0.0')), workspace=other, user=other.created_by)

        self.assertEqual(
            answer.data['detail'], 'The id acme.roadmap belongs to another app. Give yours an id of its own.'
        )

    def test_should_say_why_a_bundle_was_refused(self) -> None:
        answer = self._publish(bundle_zip(manifest(version='one')))

        self.assertEqual(answer.status_code, 400)
        self.assertIn('"version" must be three numbers', answer.data['detail'])

    def test_should_bring_a_removed_app_back_when_its_version_is_uploaded_again(self) -> None:
        self._publish(bundle_zip())
        AppInstallation.objects.filter(app__key='acme.roadmap').update(status=InstallationStatus.REMOVED)

        answer = self._publish(bundle_zip())

        self.assertEqual(answer.status_code, 201, answer.data)
        installation = AppInstallation.objects.get(app__key='acme.roadmap')
        self.assertEqual((installation.status, installation.removed_at), (InstallationStatus.ACTIVE, None))

    def test_should_keep_a_suspended_app_suspended_on_a_new_version(self) -> None:
        self._publish(bundle_zip())
        AppInstallation.objects.filter(app__key='acme.roadmap').update(status=InstallationStatus.SUSPENDED)

        self._publish(bundle_zip(manifest(version='1.1.0')))

        installation = AppInstallation.objects.get(app__key='acme.roadmap')
        self.assertEqual((installation.status, installation.version.version), (InstallationStatus.SUSPENDED, '1.1.0'))

    def test_should_leave_a_refused_bundle_unattached_for_the_sweep(self) -> None:
        upload = self._upload(bundle_zip(manifest(version='one')))

        self.client.post(
            f'/api/organizations/{self.workspace.pk}/apps/bundles/', {'upload': str(upload.pk)}, format='json'
        )

        upload.refresh_from_db()
        self.assertNotEqual(upload.state, 'attached')

    def test_should_write_a_version_over_files_an_earlier_upload_left(self) -> None:
        stale = f'apps/{App.label_for("acme.roadmap")}/1.0.0/ui/index.html'
        default_storage.save(stale, ContentFile(b'old'))

        self._publish(bundle_zip())

        with default_storage.open(stale, 'rb') as stored:
            self.assertEqual(stored.read(), b'<h1>Roadmap</h1>')

    @override_settings(TEAM_APP_URL='https://studio.example.com', APPS_DOMAIN='apps.example.com')
    def test_should_refuse_an_apps_domain_on_studio_own_site(self) -> None:
        hosting = self.client.get(f'/api/organizations/{self.workspace.pk}/apps/hosting/')

        self.assertEqual(hosting.data['available'], False)
        self.assertIn('must be a site of its own', hosting.data['reason'])

    @override_settings(APPS_DOMAIN='')
    def test_should_say_when_the_server_cannot_run_outside_apps(self) -> None:
        hosting = self.client.get(f'/api/organizations/{self.workspace.pk}/apps/hosting/')
        answer = self._publish(bundle_zip())

        self.assertEqual(hosting.data['available'], False)
        self.assertEqual(answer.data['detail'], hosting.data['reason'])

    def test_should_let_only_owners_and_admins_upload_a_bundle(self) -> None:
        billing = make_user('billing@example.com')
        make_manager(self.workspace, user=billing, role=ManagerRole.BILLING)

        self.assertEqual(_app_manager(self.admin, str(self.workspace.pk)), f'workspace-{self.workspace.pk}')
        with self.assertRaisesMessage(Exception, 'Only owners and admins can upload apps.'):
            _app_manager(billing, str(self.workspace.pk))

    def test_should_give_a_project_the_tabs_of_the_outside_apps_on_for_it(self) -> None:
        project = self._project()
        installation_id = self._publish(bundle_zip()).data['id']
        self.client.force_authenticate(project.user)

        listed = self.client.get(f'/api/projects/{project.pk}/apps/').data
        self.client.force_authenticate(self.admin)
        self.client.patch(
            f'/api/organizations/{self.workspace.pk}/apps/{installation_id}/', {'status': 'suspended'}, format='json'
        )
        self.client.force_authenticate(project.user)

        self.assertEqual(
            [(each['app'], each['outside']['group']['label']) for each in listed], [('acme.roadmap', 'Roadmap')]
        )
        self.assertEqual(self.client.get(f'/api/projects/{project.pk}/apps/').data, [])

    def test_should_serve_a_screen_on_the_app_origin_framed_by_studio_alone(self) -> None:
        self._publish(bundle_zip())
        host = f'{App.objects.get(key="acme.roadmap").origin_label}.apps.test'

        answer = self.client.get('/1.0.0/index.html', HTTP_HOST=host)

        self.assertEqual(answer.status_code, 200)
        self.assertEqual(b''.join(answer.streaming_content), b'<h1>Roadmap</h1>')
        self.assertEqual(answer['Content-Type'], 'text/html')
        self.assertIn('frame-ancestors http://localhost:5176', answer['Content-Security-Policy'])
        self.assertIn("connect-src 'self' https://api.acme.dev", answer['Content-Security-Policy'])
        self.assertNotIn('X-Frame-Options', answer)

    def test_should_serve_nothing_else_on_an_app_origin(self) -> None:
        self._publish(bundle_zip())
        host = f'{App.objects.get(key="acme.roadmap").origin_label}.apps.test'

        for path in ('/1.0.0/missing.html', '/9.9.9/index.html', f'/api/organizations/{self.workspace.pk}/apps/'):
            with self.subTest(path=path):
                self.assertEqual(self.client.get(path, HTTP_HOST=host).status_code, 404)
