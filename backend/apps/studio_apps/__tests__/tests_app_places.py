"""Where an app's tab and composer cards open: a route of its one entry, or, as before pages, a page of their own."""

from __future__ import annotations

from types import SimpleNamespace

from django.test import SimpleTestCase, override_settings

from apps.studio_apps.__tests__._bundles import manifest
from apps.studio_apps.exceptions import AppRefused
from apps.studio_apps.manifests import AppPlace, ManifestReader
from apps.studio_apps.services.app_hosting import AppHosting

ENTRY = {'ui/index.html': b''}
CARD = {'kind': 'milestone', 'label': 'Milestone', 'icon': 'flag', 'route': '/cards/milestone'}


class AppPlaceTests(SimpleTestCase):
    def test_should_open_the_tab_and_a_card_on_their_routes_of_the_one_entry(self) -> None:
        read = ManifestReader().read(manifest(adds={'tab': {'route': '/'}, 'composerCards': [CARD]}), ENTRY)

        self.assertEqual(read.tab, AppPlace(ui='ui/index.html', route='/'))
        self.assertEqual(read.cards[0].place, AppPlace(ui='ui/index.html', route='/cards/milestone'))

    def test_should_keep_a_place_that_names_its_own_page(self) -> None:
        read = ManifestReader().read(manifest(adds={'tab': {'ui': 'ui/tab/index.html'}}), {'ui/tab/index.html': b''})

        self.assertEqual(read.tab, AppPlace(ui='ui/tab/index.html'))

    def test_should_refuse_a_route_that_is_not_a_path_or_has_no_entry(self) -> None:
        refusals = {
            'must be a path': ({'route': 'cards'}, ENTRY),
            'must be a path ': ({'route': '/tickets/:id'}, ENTRY),
            'The bundle has no ui/index.html': ({'route': '/'}, {'ui/tab/index.html': b''}),
        }
        for said, (tab, files) in refusals.items():
            with self.subTest(said=said), self.assertRaisesMessage(AppRefused, said.strip()):
                ManifestReader().read(manifest(adds={'tab': tab}), files)

    @override_settings(APPS_DOMAIN='apps.test')
    def test_should_give_a_routes_place_the_entry_with_the_route_in_its_fragment(self) -> None:
        version = SimpleNamespace(app=SimpleNamespace(origin_label='a1b2'), version='1.0.0')

        self.assertEqual(
            AppHosting.place_url(version, AppPlace(ui='ui/index.html', route='/cards/milestone')),
            'https://a1b2.apps.test/1.0.0/index.html#/cards/milestone',
        )
        self.assertEqual(
            AppHosting.place_url(version, AppPlace(ui='ui/tab/index.html')),
            'https://a1b2.apps.test/1.0.0/tab/index.html',
        )
