"""The GitHub step: GitHub's app manifest flow, and the App it makes saved."""

from __future__ import annotations

from unittest import mock
from urllib.parse import parse_qs, urlsplit

from django.test import TestCase, override_settings
from django.urls import reverse
from rest_framework.test import APIClient

from apps.github.services.sign_in_callback import GithubSignInCallback
from utils.instance import InstanceValues

from apps.instance.models import InstanceSettings
from apps.instance.services.setup_code import SetupCode

GITHUB_NAMES = (
    'GITHUB_APP_ID', 'GITHUB_APP_SLUG', 'GITHUB_APP_PRIVATE_KEY', 'GITHUB_WEBHOOK_SECRET', 'GITHUB_CLIENT_ID',
    'GITHUB_CLIENT_SECRET', 'SITE_URL', 'TEAM_APP_URL',
)
APP = {
    'id': 4242, 'slug': 'blacksmith-studio-acme', 'pem': '-----BEGIN RSA PRIVATE KEY-----', 'webhook_secret': 'whsec',
    'client_id': 'Iv1.abc', 'client_secret': 'shh',
}


@override_settings(
    BILLING_MODE='usage', SITE_URL='https://api.studio.acme.dev', TEAM_APP_URL='https://studio.acme.dev',
    GITHUB_APP_SLUG='',
)
class SetupGithubTests(TestCase):
    def setUp(self) -> None:
        self.client = APIClient(HTTP_X_SETUP_CODE=SetupCode.issue())

    def _start(self, organization: str = '') -> dict:
        response = self.client.post(
            reverse('instance-setup-github-manifest'), {'organization': organization}, format='json',
        )
        self.assertEqual(response.status_code, 200)
        return response.json()

    def test_should_ask_github_for_an_app_with_this_instances_addresses(self) -> None:
        manifest = self._start()['manifest']
        self.assertEqual(manifest['hook_attributes']['url'], 'https://api.studio.acme.dev/api/webhooks/github')
        self.assertEqual(manifest['callback_urls'], ['https://studio.acme.dev/auth/github/callback'])
        self.assertEqual(manifest['default_permissions']['pull_requests'], 'write')
        self.assertLessEqual(len(manifest['name']), 34)

    def test_should_make_the_app_in_an_organisation_when_one_is_named(self) -> None:
        post_url = self._start('acme-inc')['post_url']
        self.assertTrue(post_url.startswith('https://github.com/organizations/acme-inc/settings/apps/new?state='))

    def test_should_save_the_app_github_made_and_send_the_owner_to_install_it(self) -> None:
        state = parse_qs(urlsplit(self._start()['post_url']).query)['state'][0]
        with mock.patch('clients.github.GithubClient.convert_manifest', return_value=APP) as convert:
            response = self.client.post(
                reverse('instance-setup-github-callback'), {'code': 'gh-code', 'state': state}, format='json',
            )
        self.assertEqual(response.status_code, 200)
        convert.assert_called_once_with('gh-code')
        self.assertEqual(response.json()['install_url'], 'https://github.com/apps/blacksmith-studio-acme/installations/new')
        self.assertEqual(
            (InstanceValues.get('GITHUB_APP_ID'), InstanceValues.get('GITHUB_CLIENT_SECRET')), ('4242', 'shh'),
        )
        self.assertIn('github', InstanceSettings.load().steps_done)

    def test_should_refuse_a_state_it_did_not_issue(self) -> None:
        response = self.client.post(
            reverse('instance-setup-github-callback'), {'code': 'gh-code', 'state': 'forged'}, format='json',
        )
        self.assertEqual(response.status_code, 400)
        self.assertIn('state', response.json())

    def test_should_bring_github_sign_in_back_to_the_instance(self) -> None:
        self.assertEqual(GithubSignInCallback.url(), 'https://studio.acme.dev/auth/github/callback')
        self.assertEqual(GithubSignInCallback.allowed(), ['https://studio.acme.dev/auth/github/callback'])
