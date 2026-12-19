"""The apps CLI's sign-in: it begins and polls; the person approves it in Studio for a workspace they manage apps
in, and the CLI takes a key, once, that reaches only that workspace's apps."""

from __future__ import annotations

from datetime import timedelta
from types import SimpleNamespace
from unittest.mock import patch
from uuid import uuid4

from django.utils import timezone
from rest_framework.test import APIClient

from apps.organizations.__tests__.factories import make_manager, make_user, make_workspace
from apps.organizations.enums import ManagerRole, OrganizationKind
from apps.organizations.models import OrganizationManager
from apps.studio_apps.__tests__._app_upload_test_case import AppUploadTestCase
from apps.studio_apps.__tests__._bundles import bundle_zip, manifest
from apps.studio_apps.models import DeveloperKey, DeveloperSignIn
from apps.uploads.services import UploadGrants

SIGN_INS = '/api/apps/developer/sign-ins/'


class _DeveloperCase(AppUploadTestCase):
    def setUp(self) -> None:
        super().setUp()
        self.cli = APIClient()

    def _begin(self) -> dict:
        response = self.cli.post(SIGN_INS, {'name': 'ada-laptop'}, format='json')
        self.assertEqual(response.status_code, 201, response.content)
        return response.data

    def _collect(self, device_code: str):
        return self.cli.post(f'{SIGN_INS}collect/', {'device_code': device_code}, format='json')

    def _approve(self, code: str, workspace=None):
        workspace = workspace or self.workspace
        return self.client.post(f'{SIGN_INS}{code}/approve/', {'workspace': str(workspace.pk)}, format='json')

    def _signed_in(self) -> str:
        begun = self._begin()
        self._approve(begun['user_code'])
        return self._collect(begun['device_code']).data['key']

    def _as_key(self, key: str) -> APIClient:
        client = APIClient()
        client.credentials(HTTP_AUTHORIZATION=f'DeveloperKey {key}')
        return client


class DeveloperSignInTests(_DeveloperCase):
    def test_should_begin_with_a_short_code_and_a_link_to_approve_it(self) -> None:
        begun = self._begin()

        self.assertRegex(begun['user_code'], r'^[A-Z0-9]{4}-[A-Z0-9]{4}$')
        self.assertTrue(begun['verification_url'].endswith(f'/developer/sign-in?code={begun["user_code"]}'))
        self.assertEqual(self._collect(begun['device_code']).data['state'], 'pending')

    def test_should_show_the_waiting_sign_in_with_the_workspaces_it_may_be_for(self) -> None:
        begun = self._begin()

        shown = self.client.get(f'{SIGN_INS}{begun["user_code"].lower()}/')

        self.assertEqual(shown.status_code, 200, shown.content)
        self.assertEqual(shown.data['name'], 'ada-laptop')
        self.assertEqual([each['id'] for each in shown.data['workspaces']], [str(self.workspace.pk)])

    def test_should_hand_the_key_over_once_approved_and_only_once(self) -> None:
        begun = self._begin()

        self.assertEqual(self._approve(begun['user_code']).status_code, 204)
        collected = self._collect(begun['device_code'])
        again = self._collect(begun['device_code'])

        self.assertEqual(collected.data['state'], 'approved')
        self.assertTrue(collected.data['key'].startswith(DeveloperKey.PREFIX))
        self.assertEqual(collected.data['workspace']['id'], str(self.workspace.pk))
        self.assertEqual((again.data['state'], again.data['key']), ('collected', ''))
        self.assertEqual(DeveloperKey.objects.get().name, 'ada-laptop')

    def test_should_tell_the_cli_it_was_denied(self) -> None:
        begun = self._begin()

        self.client.post(f'{SIGN_INS}{begun["user_code"]}/deny/')

        self.assertEqual(self._collect(begun['device_code']).data['state'], 'denied')
        self.assertEqual(self._approve(begun['user_code']).status_code, 400)

    def test_should_refuse_a_workspace_the_person_cannot_manage_apps_in(self) -> None:
        other = make_workspace(OrganizationKind.TEAM, owner=make_user('owner-2@example.com'), name='Other')
        begun = self._begin()

        refused = self._approve(begun['user_code'], workspace=other)

        self.assertEqual(refused.status_code, 400)
        self.assertEqual(self._collect(begun['device_code']).data['state'], 'pending')

    def test_should_let_a_code_run_out(self) -> None:
        begun = self._begin()
        DeveloperSignIn.objects.update(expires_at=timezone.now() - timedelta(seconds=1))

        self.assertEqual(self._approve(begun['user_code']).status_code, 400)
        self.assertEqual(self._collect(begun['device_code']).data['state'], 'expired')

    def test_should_not_know_a_device_code_it_never_gave(self) -> None:
        self.assertEqual(self._collect('made-up').status_code, 404)


class DeveloperKeyTests(_DeveloperCase):
    def test_should_say_who_and_where_the_key_is_for(self) -> None:
        me = self._as_key(self._signed_in()).get('/api/apps/developer/me/')

        self.assertEqual(me.status_code, 200, me.content)
        self.assertEqual((me.data['workspace']['id'], me.data['key']), (str(self.workspace.pk), 'ada-laptop'))

    def test_should_review_and_add_a_bundle_in_its_own_workspace(self) -> None:
        cli = self._as_key(self._signed_in())
        upload = self._upload(bundle_zip(manifest()))
        apps = f'/api/organizations/{self.workspace.pk}/apps/bundles/'

        reviewed = cli.post(f'{apps}review/', {'upload': str(upload.pk)}, format='json')
        added = cli.post(apps, {'upload': str(upload.pk)}, format='json')

        self.assertEqual((reviewed.status_code, added.status_code), (200, 201), added.content)

    def test_should_grant_an_upload_of_a_bundle_into_its_workspace(self) -> None:
        cli = self._as_key(self._signed_in())
        granted = SimpleNamespace(
            upload=SimpleNamespace(pk=uuid4()), put_url='https://bucket.test/b', headers={}, expires_at=timezone.now()
        )
        with patch.object(UploadGrants, 'grant', return_value=granted) as grant:
            answer = cli.post(
                f'/api/organizations/{self.workspace.pk}/apps/bundles/upload/',
                {'name': 'roadmap.zip', 'size': 120},
                format='json',
            )

        self.assertEqual(answer.status_code, 201, answer.content)
        self.assertEqual(answer.data['put_url'], 'https://bucket.test/b')
        self.assertEqual(
            grant.call_args.kwargs,
            {
                'user': self.admin,
                'purpose': 'app_bundle',
                'owner_id': str(self.workspace.pk),
                'content_type': 'application/zip',
                'name': 'roadmap.zip',
                'size': 120,
            },
        )

    def test_should_keep_a_key_to_its_own_workspace(self) -> None:
        other = make_workspace(OrganizationKind.TEAM, owner=make_user('owner-2@example.com'), name='Other')
        make_manager(other, user=self.admin, role=ManagerRole.ADMIN)
        cli = self._as_key(self._signed_in())

        refused = cli.post(f'/api/organizations/{other.pk}/apps/bundles/review/', {'upload': 'x'}, format='json')

        self.assertEqual(refused.status_code, 403)

    def test_should_refuse_a_key_where_the_person_no_longer_manages_apps(self) -> None:
        cli = self._as_key(self._signed_in())
        OrganizationManager.objects.filter(organization=self.workspace, user=self.admin).delete()

        refused = cli.post(f'/api/organizations/{self.workspace.pk}/apps/bundles/review/', {}, format='json')

        self.assertEqual(refused.status_code, 403)

    def test_should_refuse_a_key_once_revoked_or_signed_out(self) -> None:
        key = self._signed_in()
        listed = self.client.get('/api/apps/developer/keys/')
        self.assertEqual([each['name'] for each in listed.data['results']], ['ada-laptop'])

        self.assertEqual(
            self.client.delete(f'/api/apps/developer/keys/{listed.data["results"][0]["id"]}/').status_code, 204
        )
        self.assertEqual(self._as_key(key).get('/api/apps/developer/me/').status_code, 401)

        second = self._signed_in()
        self.assertEqual(self._as_key(second).delete('/api/apps/developer/me/').status_code, 204)
        self.assertEqual(self._as_key(second).get('/api/apps/developer/me/').status_code, 401)

    def test_should_refuse_a_made_up_key(self) -> None:
        self.assertEqual(self._as_key('bsk_0000.nope').get('/api/apps/developer/me/').status_code, 401)
        self.assertEqual(
            self._as_key(f'{DeveloperKey.PREFIX}{make_user("x@example.com").pk}.x')
            .get('/api/apps/developer/me/')
            .status_code,
            401,
        )
