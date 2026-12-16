"""`INSTANCE_APPS` and `GET /api/instance/`: which apps a deployment runs,
the kinds of workspace it offers, and where its links open."""

from __future__ import annotations

from types import SimpleNamespace

from django.test import SimpleTestCase, TestCase, override_settings
from django.urls import reverse
from rest_framework.test import APIClient

from apps.billing.__tests__.factories import make_user
from apps.organizations.workspace import Workspace
from utils.instance import Instance, InstanceApp

TEAM_ONLY = {'INSTANCE_APPS': 'team', 'FRONTEND_URL': 'https://app.example.com', 'TEAM_APP_URL': 'https://studio.example.com'}


class InstanceAppsTests(SimpleTestCase):
    @override_settings(INSTANCE_APPS='user,team,admin')
    def test_should_offer_every_kind_with_every_app(self) -> None:
        self.assertEqual(set(Instance.workspace_kinds()), {'personal', 'team', 'school', 'hiring'})

    @override_settings(INSTANCE_APPS=' Team ')
    def test_should_offer_only_teams_on_a_team_only_instance(self) -> None:
        self.assertEqual(Instance.enabled_apps(), (InstanceApp.TEAM,))
        self.assertEqual(Instance.workspace_kinds(), ('team',))

    @override_settings(INSTANCE_APPS='nonsense')
    def test_should_run_every_app_when_none_is_known(self) -> None:
        self.assertEqual(Instance.enabled_apps(), Instance.ALL_APPS)

    @override_settings(**TEAM_ONLY)
    def test_should_open_account_links_in_the_team_app_without_the_user_app(self) -> None:
        self.assertEqual(Workspace.main_app_url(), 'https://studio.example.com')

    @override_settings(INSTANCE_APPS='user,team', FRONTEND_URL='https://app.example.com')
    def test_should_open_account_links_in_the_user_app_when_on(self) -> None:
        self.assertEqual(Workspace.main_app_url(), 'https://app.example.com')

    @override_settings(**TEAM_ONLY)
    def test_should_keep_a_teams_links_on_the_team_app(self) -> None:
        workspace = Workspace(SimpleNamespace(pk='w1', kind='team', name='Acme'))
        self.assertEqual(workspace.url(), 'https://studio.example.com/w1')


class InstanceEndpointTests(TestCase):
    @override_settings(BILLING_MODE='usage', INSTANCE_APPS='team')
    def test_should_describe_a_self_hosted_instance(self) -> None:
        response = APIClient().get(reverse('instance'))
        self.assertEqual(response.status_code, 200)
        body = response.json()
        self.assertEqual(
            (body['billing_mode'], body['apps'], body['workspace_kinds']), ('usage', ['team'], ['team']),
        )
        self.assertEqual(set(body['firebase']), {'api_key', 'auth_domain', 'project_id', 'app_id'})

    @override_settings(INSTANCE_APPS='team')
    def test_should_refuse_a_kind_the_instance_does_not_offer(self) -> None:
        client = APIClient()
        client.force_authenticate(make_user())
        response = client.post(
            reverse('organization-list-create'), {'kind': 'school', 'name': 'Acme', 'billing_email': 'a@example.com'}, format='json',
        )
        self.assertEqual(response.status_code, 400)
        self.assertIn('kind', response.json())
