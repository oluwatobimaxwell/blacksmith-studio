"""What a visitor to a sleeping or missing preview gets."""

from __future__ import annotations

from unittest import mock

from django.test import SimpleTestCase

from services.preview_host.server.config import config
from services.preview_host.server.waker import Waker


class WakerTests(SimpleTestCase):
    def test_should_say_nothing_is_here_for_an_unknown_host(self) -> None:
        client = mock.Mock()
        client.containers.list.return_value = []

        status, _ = Waker(client).visit('ghost.preview.test')

        self.assertEqual(status, 404)

    def test_should_start_addons_before_the_app(self) -> None:
        started = []
        app = mock.Mock(status='exited', labels={'blacksmith.preview.role': 'app'})
        app.start.side_effect = lambda: started.append('app')
        db = mock.Mock(status='exited', labels={'blacksmith.preview.role': 'addon'})
        db.start.side_effect = lambda: started.append('db')
        client = mock.Mock()
        client.containers.list.return_value = [app, db]

        status, _ = Waker(client).visit('shop.preview.test')

        self.assertEqual(status, 503)
        self.assertEqual(started, ['db', 'app'])

    def test_should_not_wake_again_within_the_cooldown(self) -> None:
        app = mock.Mock(status='exited', labels={'blacksmith.preview.role': 'app'})
        client = mock.Mock()
        client.containers.list.return_value = [app]
        waker = Waker(client)

        waker.visit('shop.preview.test')
        waker.visit('shop.preview.test')

        self.assertEqual(app.start.call_count, 1)


class WakePageTests(SimpleTestCase):
    def test_should_reload_only_while_waking(self) -> None:
        from services.preview_host.server.waker.wake_page import WakePage

        self.assertIn('http-equiv="refresh"', WakePage.waking().render('shop.preview.test'))
        self.assertNotIn('http-equiv="refresh"', WakePage.paused().render('shop.preview.test'))

    def test_should_show_the_address_escaped(self) -> None:
        from services.preview_host.server.waker.wake_page import WakePage

        page = WakePage.missing().render('<b>shop</b>.preview.test:443')

        self.assertIn('&lt;b&gt;shop&lt;/b&gt;.preview.test', page)
        self.assertNotIn(':443', page)

    def test_should_offer_the_app_where_the_preview_will_not_open(self) -> None:
        from services.preview_host.server.waker.wake_page import WakePage

        with mock.patch.object(config, 'app_url', 'https://app.example.test'):
            self.assertIn('href="https://app.example.test"', WakePage.paused().render())
            self.assertIn('href="https://app.example.test"', WakePage.missing().render())
            self.assertNotIn('class="cta"', WakePage.waking().render())
