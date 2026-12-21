"""What an app's screens may put in a chat: the chats they write messages in, the composer cards they add, and calls to
their app's own tools."""

from __future__ import annotations

import json
from unittest import mock

from django.core.cache import cache
from django.test import SimpleTestCase

from apps.studio_apps.__tests__._app_api_test_case import GRANTED
from apps.studio_apps.__tests__._app_backend_test_case import FILES, SERVER, AppBackendTestCase
from apps.studio_apps.__tests__._bundles import bundle_zip, manifest
from apps.studio_apps.exceptions import AppRefused
from apps.studio_apps.manifests import ManifestReader
from apps.studio_apps.models import App, AppInstallation
from apps.studio_apps.proxying import AppServerAnswer

TAB = {'ui': 'ui/index.html'}
CARD = {'kind': 'milestone', 'label': 'Milestone', 'icon': 'flag', 'ui': 'ui/pick.html'}
PICKING = {'ui/index.html': b'', 'ui/pick.html': b''}


class ChatsManifestTests(SimpleTestCase):
    def test_should_read_the_chats_and_cards(self) -> None:
        read = ManifestReader().read(
            manifest(calls=['chat', 'session'], adds={'tab': TAB, 'composerCards': [CARD]}), PICKING
        )

        self.assertEqual(read.calls, ('chat', 'session'))
        self.assertEqual(
            [(card.kind, card.label, card.icon, card.place.ui) for card in read.cards],
            [('milestone', 'Milestone', 'flag', 'ui/pick.html')],
        )
        self.assertEqual(
            (ManifestReader().read(manifest(), PICKING).calls, ManifestReader().read(manifest(), PICKING).cards),
            ((), ()),
        )

    def test_should_say_what_to_fix(self) -> None:
        cases = {
            '"calls" must list the chats it writes in': manifest(calls=['everywhere']),
            'Each of "adds.composerCards" needs a lowercase "kind"': manifest(
                adds={'tab': TAB, 'composerCards': [{**CARD, 'kind': 'Mile Stone'}]}
            ),
            '"adds.composerCards" names "milestone" twice': manifest(adds={'tab': TAB, 'composerCards': [CARD, CARD]}),
            'The card "milestone" needs a "label"': manifest(
                adds={'tab': TAB, 'composerCards': [{**CARD, 'label': ''}]}
            ),
            'The card "milestone"\'s "ui" must name an HTML file under "ui/"': manifest(
                adds={'tab': TAB, 'composerCards': [{**CARD, 'ui': 'pick.html'}]}
            ),
            'The bundle has no ui/other.html': manifest(
                adds={'tab': TAB, 'composerCards': [{**CARD, 'ui': 'ui/other.html'}]}
            ),
        }
        for said, raw in cases.items():
            with self.subTest(said=said), self.assertRaisesMessage(AppRefused, said):
                ManifestReader().read(raw, PICKING)


class AppChatsTests(AppBackendTestCase):
    def setUp(self) -> None:
        super().setUp()
        cache.clear()
        adds = {
            'tab': TAB,
            'tools': [
                {'name': 'list_plans', 'description': 'Lists plans.'},
                {'name': 'move_plan', 'description': 'Moves a plan.', 'callers': ['screen']},
            ],
            'composerCards': [CARD],
        }
        raw = manifest(version='1.2.0', permissions=GRANTED, server=SERVER, adds=adds, calls=['session'])
        answer = self._publish(bundle_zip(raw, {**FILES, 'ui/pick.html': '<h1>Pick</h1>'}))
        self.outside = answer.data['outside']
        self.installation = AppInstallation.objects.select_related('version').get(app__key='acme.roadmap')
        self.runner.bring_up(self.installation)

    def test_should_tell_studio_where_the_screens_write_and_where_cards_are_picked(self) -> None:
        label = App.objects.get(key='acme.roadmap').origin_label

        self.assertEqual(self.outside['calls'], ['session'])
        self.assertEqual(
            self.outside['composer_cards'],
            [
                {
                    'kind': 'milestone',
                    'label': 'Milestone',
                    'icon': 'flag',
                    'url': f'https://{label}.apps.test/1.2.0/pick.html',
                }
            ],
        )

    def test_should_let_a_screen_call_only_the_tools_marked_for_screens(self) -> None:
        reply = {'jsonrpc': '2.0', 'id': 1, 'result': {'content': [{'type': 'text', 'text': 'moved'}]}}
        answer = AppServerAnswer(status=200, content_type='application/json', body=json.dumps(reply).encode())

        with mock.patch(
            'apps.studio_apps.services.app_server_proxy.AppServerProxy.forward', return_value=answer
        ) as forward:
            moved = self._api('post', 'tools/call/', self._token(), {'name': 'move_plan', 'arguments': {'to': 'Q2'}})
            listed = self._api('post', 'tools/call/', self._token(), {'name': 'list_plans'})

        self.assertEqual(
            (moved.status_code, moved.data), (200, {'content': [{'type': 'text', 'text': 'moved'}], 'isError': False})
        )
        self.assertEqual(
            json.loads(forward.call_args.kwargs['body'])['params'], {'name': 'move_plan', 'arguments': {'to': 'Q2'}}
        )
        self.assertTrue(listed.data['isError'])
        self.assertEqual(forward.call_count, 1)
