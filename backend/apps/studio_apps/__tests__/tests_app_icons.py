"""An app's icon kept by Studio from its latest save, and served on the app's own origin, so it shows while no
machine runs the app."""

from __future__ import annotations

from unittest.mock import patch


from apps.studio_apps.__tests__._bundles import bundle_zip, manifest
from apps.studio_apps.__tests__.tests_app_builds import _AppChatTestCase
from apps.studio_apps.models import App
from apps.studio_apps.services.app_hosting import AppHosting
from apps.studio_apps.sources import AppIconKeeper, AppSourceHistory
from apps.uploads.enums import UploadPurpose
from apps.uploads.services.upload_grants import UploadGrants

PNG = b'\x89PNG\r\n\x1a\n' + b'\x00' * 32
OTHER_PNG = b'\x89PNG\r\n\x1a\n' + b'\x01' * 32


class AppIconKeeperTests(_AppChatTestCase):
    def setUp(self) -> None:
        super().setUp()
        for target in ('apps.studio_apps.sources.app_icon_keeper.Bucket',):
            patcher = patch(target, return_value=self.bucket)
            patcher.start()
            self.addCleanup(patcher.stop)

    def _save(self, logo: str | None, files: dict[str, bytes | str]):
        raw = {**manifest(), **({'logo': logo} if logo else {})}
        archive = bundle_zip(raw, files)
        granted = UploadGrants(bucket=self.bucket).grant(
            user=self.admin, purpose=UploadPurpose.APP_SOURCE, owner_id=str(self.app.pk),
            name='source.zip', content_type='application/zip', size=len(archive),
        )
        self.bucket.arrive(granted.upload.key, size=len(archive), content_type='application/zip')
        with patch('apps.studio_apps.tasks.keep_app_icon.delay'):
            saved = AppSourceHistory(bucket=self.bucket).save(user=self.admin, app=self.app, upload_id=str(granted.upload.pk))
        self.bucket.bodies[saved.key] = archive
        return saved

    def _keep(self, source) -> str:
        key = AppIconKeeper(bucket=self.bucket).keep(source)
        self.app.refresh_from_db()
        return key

    def test_should_keep_the_icon_its_manifest_names_as_a_file_of_its_own(self) -> None:
        key = self._keep(self._save('ui/icon.png', {'ui/icon.png': PNG}))

        self.assertTrue(key.startswith(f'apps/{self.app.pk}/icon/') and key.endswith('.png'))
        self.assertEqual(self.app.logo_key, key)
        self.assertEqual(self.bucket.bodies[key], PNG)

    def test_should_keep_the_same_key_for_the_same_icon_and_drop_the_one_replaced(self) -> None:
        first = self._keep(self._save('ui/icon.png', {'ui/icon.png': PNG}))
        self.assertEqual(self._keep(self._save('ui/icon.png', {'ui/icon.png': PNG})), first)

        second = self._keep(self._save('ui/icon.png', {'ui/icon.png': OTHER_PNG}))

        self.assertNotEqual(second, first)
        self.assertIn(first, self.bucket.deleted)

    def test_should_keep_none_for_a_save_whose_manifest_names_none_or_no_image(self) -> None:
        self._keep(self._save('ui/icon.png', {'ui/icon.png': PNG}))

        self.assertEqual(self._keep(self._save(None, {'ui/index.html': '<p>hi</p>'})), '')
        self.assertEqual(self._keep(self._save('ui/icon.svg', {'ui/icon.svg': '<svg/>'})), '')
        self.assertEqual(self.app.logo_key, '')

    def test_should_keep_the_icon_once_a_save_is_committed(self) -> None:
        raw = {**manifest(), 'logo': 'ui/icon.png'}
        archive = bundle_zip(raw, {'ui/icon.png': PNG})
        granted = UploadGrants(bucket=self.bucket).grant(
            user=self.admin, purpose=UploadPurpose.APP_SOURCE, owner_id=str(self.app.pk),
            name='source.zip', content_type='application/zip', size=len(archive),
        )
        self.bucket.arrive(granted.upload.key, size=len(archive), content_type='application/zip')
        with patch('apps.studio_apps.tasks.keep_app_icon.delay') as keep, self.captureOnCommitCallbacks(execute=True):
            saved = AppSourceHistory(bucket=self.bucket).save(user=self.admin, app=self.app, upload_id=str(granted.upload.pk))

        keep.assert_called_once_with(source_id=str(saved.pk))

    def test_should_serve_a_dev_install_s_icon_from_its_own_app_on_the_dev_install_s_origin(self) -> None:
        dev = App.objects.create(key=App.dev_key('acme.roadmap', self.app.publisher_id, self.admin.pk), publisher=self.app.publisher, developer=self.admin)
        key = self._keep(self._save('ui/icon.png', {'ui/icon.png': PNG}))
        dev.refresh_from_db()

        self.assertEqual(dev.logo_key, key)
        name = AppIconKeeper.name_of(key)
        self.assertEqual(AppIconKeeper.url_of(dev), f'{AppHosting.origin_of(dev)}/_icon/{name}')

        answer = self.client.get(f'/_icon/{name}', HTTP_HOST=f'{dev.origin_label}.apps.test')

        self.assertEqual(answer.status_code, 200)
        self.assertEqual(answer.content, PNG)
        self.assertEqual(answer['Content-Type'], 'image/png')
        self.assertIn('immutable', answer['Cache-Control'])

    def test_should_serve_no_icon_by_another_name(self) -> None:
        self._keep(self._save('ui/icon.png', {'ui/icon.png': PNG}))

        answer = self.client.get('/_icon/old.png', HTTP_HOST=f'{self.app.origin_label}.apps.test')

        self.assertEqual(answer.status_code, 404)

    def test_should_give_no_address_to_an_app_with_no_icon_kept(self) -> None:
        self.assertEqual(AppIconKeeper.url_of(self.app), '')

    def test_should_show_the_icon_on_a_chat_s_apps_and_its_codebases(self) -> None:
        self._keep(self._save('ui/icon.png', {'ui/icon.png': PNG}))
        session = self._chat(self.admin, app=self.app)
        self.client.force_authenticate(self.admin)
        url = AppIconKeeper.url_of(self.app)

        chat = self.client.get(f'/api/project-sessions/{session.pk}/').json()
        codebases = self.client.get(f'/api/project-sessions/{session.pk}/codebases/').json()

        self.assertEqual([app['logo_url'] for app in chat['apps']], [url])
        self.assertEqual([each['logo_url'] for each in codebases], ['', url])
