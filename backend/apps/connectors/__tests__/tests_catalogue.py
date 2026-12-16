"""Connecting a built-in service: its address and sign-in scheme filled in, only its key asked for."""

from __future__ import annotations

from unittest.mock import patch

from django.test import TestCase
from rest_framework.test import APITestCase

from apps.organizations.__tests__.factories import make_manager, make_user
from apps.organizations.enums import ManagerRole
from apps.sprints.services.__tests__._factories import seed_project, seed_user
from utils.secret_box import SecretBox

from apps.connectors.catalogue import ConnectorCatalogue
from apps.connectors.exceptions import ConnectorRefused
from apps.connectors.services import ConnectorService

CHECK = 'apps.connectors.services.connector_service.ConnectorAddress.check'
LIST_TOOLS = 'apps.connectors.services.connector_service.McpClient.list_tools'


class CatalogueTests(TestCase):
    def setUp(self) -> None:
        self.user = seed_user()
        self.organization = seed_project(self.user).organization

    def _add(self, key: str, credential: str = ''):
        with patch(CHECK), patch(LIST_TOOLS, return_value=[{'name': 'search'}]):
            return ConnectorService().add_from_catalogue(organization=self.organization, actor=self.user, key=key, credential=credential)

    def test_should_send_the_key_in_the_services_own_scheme(self) -> None:
        sentry = self._add('sentry', ' sntryu_abc ')

        self.assertEqual((sentry.url, sentry.header_name, sentry.catalogue_key), ('https://mcp.sentry.dev/mcp', 'Authorization', 'sentry'))
        self.assertEqual(SecretBox.default().open(sentry.sealed_credential), 'Sentry-Bearer sntryu_abc')

    def test_should_connect_a_service_that_needs_no_key(self) -> None:
        deepwiki = self._add('deepwiki')

        self.assertEqual((deepwiki.auth, deepwiki.sealed_credential), ('none', ''))

    def test_should_turn_on_the_tools_we_know_only_read(self) -> None:
        with patch(CHECK), patch(LIST_TOOLS, return_value=[{'name': 'read_wiki_contents'}, {'name': 'other'}]):
            deepwiki = ConnectorService().add_from_catalogue(organization=self.organization, actor=self.user, key='deepwiki')

        self.assertEqual((deepwiki.setting_of('read_wiki_contents'), deepwiki.setting_of('other')), ('on', 'off'))

    def test_should_ask_for_the_key_a_service_needs(self) -> None:
        with self.assertRaisesMessage(ConnectorRefused, 'Enter your Linear personal API key.'):
            self._add('linear')

    def test_should_not_offer_github_which_every_session_already_has(self) -> None:
        with self.assertRaisesMessage(ConnectorRefused, 'no such service'):
            self._add('github')

    def test_should_send_a_service_its_members_sign_in_to_through_signing_in(self) -> None:
        with self.assertRaisesMessage(ConnectorRefused, 'by signing in'):
            self._add('notion')

    def test_should_refuse_a_service_that_cannot_be_connected_yet(self) -> None:
        with self.assertRaisesMessage(ConnectorRefused, 'cannot be connected yet'):
            self._add('figma')

    def test_should_offer_every_available_service_an_https_address(self) -> None:
        for entry in ConnectorCatalogue.ENTRIES:
            if entry.available:
                self.assertTrue(entry.url.startswith('https://'), entry.key)


class CatalogueViewTests(APITestCase):
    def setUp(self) -> None:
        self.organization = seed_project(seed_user()).organization
        self.admin = make_user('admin@example.com')
        make_manager(self.organization, user=self.admin, role=ManagerRole.ADMIN)
        self.client.force_authenticate(self.admin)
        self.url = f'/api/organizations/{self.organization.pk}/connectors/catalogue/'

    def test_should_list_the_services_marking_the_ones_not_ready(self) -> None:
        listed = {entry['key']: entry['available'] for entry in self.client.get(self.url).data}

        self.assertTrue(listed['linear'])
        self.assertNotIn('github', listed)
        self.assertTrue(listed['notion'])
        self.assertFalse(listed['figma'])

    def test_should_connect_one_with_only_its_key(self) -> None:
        with patch(CHECK), patch(LIST_TOOLS, return_value=[{'name': 'search'}]):
            answer = self.client.post(f'{self.url}linear/', {'credential': 'lin_api_x'}, format='json')

        self.assertEqual(answer.status_code, 201)
        self.assertEqual((answer.data['catalogue_key'], answer.data['has_credential']), ('linear', True))
