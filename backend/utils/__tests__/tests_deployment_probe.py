"""Fetching a URL a stranger typed, from inside our own network.

Most of what this holds is refusals. A probe that will follow a
redirect onto the metadata service, or resolve a hostname somebody
pointed at `127.0.0.1`, is a way to read our infrastructure with our
own credentials — so the tests are written from that direction rather
than from the happy path.
"""

from __future__ import annotations

from unittest import mock

import requests
from django.test import SimpleTestCase

from utils.deployment_probe import DeploymentProbe


def _resolves_to(address: str):
    return mock.Mock(
        return_value=[(2, 1, 6, '', (address, 443))],
    )


def _answers(status: int, headers: dict | None = None):
    response = mock.Mock()
    response.status_code = status
    response.headers = headers or {}
    response.close = mock.Mock()
    return mock.Mock(return_value=response)


class ProbeRefusalTests(SimpleTestCase):
    def setUp(self) -> None:
        self.get = mock.Mock()
        patcher = mock.patch('requests.Session.get', self.get)
        patcher.start()
        self.addCleanup(patcher.stop)

    def test_should_refuse_anything_that_is_not_https(self) -> None:
        # The scheme list is where `file://` and friends get in.
        for url in ('http://example.com', 'file:///etc/passwd', 'ftp://x.io'):
            result = DeploymentProbe().check(url)

            self.assertFalse(result.ok, url)
            self.get.assert_not_called()

    def test_should_refuse_a_host_that_resolves_to_localhost(self) -> None:
        with mock.patch('socket.getaddrinfo', _resolves_to('127.0.0.1')):
            result = DeploymentProbe().check('https://myapp.test')

        self.assertFalse(result.ok)
        self.get.assert_not_called()

    def test_should_refuse_a_private_network(self) -> None:
        for address in ('10.1.2.3', '192.168.0.5', '172.16.4.4'):
            with mock.patch('socket.getaddrinfo', _resolves_to(address)):
                result = DeploymentProbe().check('https://myapp.test')

            self.assertFalse(result.ok, address)

    def test_should_refuse_the_cloud_metadata_service(self) -> None:
        # `169.254.169.254` is the address this whole check exists for.
        with mock.patch('socket.getaddrinfo', _resolves_to('169.254.169.254')):
            result = DeploymentProbe().check('https://metadata.test')

        self.assertFalse(result.ok)
        self.get.assert_not_called()

    def test_should_not_name_what_it_found_inside(self) -> None:
        # A probe that reports which internal addresses answered is a
        # port scanner with our IP on it.
        with mock.patch('socket.getaddrinfo', _resolves_to('10.0.0.1')):
            result = DeploymentProbe().check('https://myapp.test')

        self.assertNotIn('10.0.0.1', result.reason)
        self.assertNotIn('private', result.reason.lower())

    def test_should_refuse_a_name_that_does_not_resolve(self) -> None:
        import socket as socket_module

        with mock.patch(
            'socket.getaddrinfo', side_effect=socket_module.gaierror,
        ):
            result = DeploymentProbe().check('https://nothing.test')

        self.assertFalse(result.ok)


class ProbeRedirectTests(SimpleTestCase):
    def test_should_refuse_a_redirect_off_a_public_host(self) -> None:
        # The classic bypass: a public URL that 302s inward.
        with (
            mock.patch('socket.getaddrinfo', _resolves_to('93.184.216.34')),
            mock.patch(
                'requests.Session.get',
                _answers(302, {'Location': 'http://169.254.169.254/latest/'}),
            ),
        ):
            result = DeploymentProbe().check('https://myapp.test')

        self.assertFalse(result.ok)

    def test_should_follow_a_redirect_that_stays_public(self) -> None:
        answers = [
            mock.Mock(
                status_code=301,
                headers={'Location': 'https://www.myapp.test/'},
                close=mock.Mock(),
            ),
            mock.Mock(status_code=200, headers={}, close=mock.Mock()),
        ]
        with (
            mock.patch('socket.getaddrinfo', _resolves_to('93.184.216.34')),
            mock.patch('requests.Session.get', side_effect=answers),
        ):
            result = DeploymentProbe().check('https://myapp.test')

        self.assertTrue(result.ok)
        self.assertEqual(result.status, 200)

    def test_should_give_up_on_a_redirect_loop(self) -> None:
        looping = mock.Mock(
            status_code=302,
            headers={'Location': 'https://myapp.test/'},
            close=mock.Mock(),
        )
        with (
            mock.patch('socket.getaddrinfo', _resolves_to('93.184.216.34')),
            mock.patch('requests.Session.get', return_value=looping),
        ):
            result = DeploymentProbe().check('https://myapp.test')

        self.assertFalse(result.ok)


class ProbeAnswerTests(SimpleTestCase):
    def setUp(self) -> None:
        patcher = mock.patch(
            'socket.getaddrinfo', _resolves_to('93.184.216.34'),
        )
        patcher.start()
        self.addCleanup(patcher.stop)

    def test_should_accept_anything_in_the_two_hundreds(self) -> None:
        for status in (200, 201, 204):
            with mock.patch('requests.Session.get', _answers(status)):
                result = DeploymentProbe().check('https://myapp.test')

            self.assertTrue(result.ok, status)
            self.assertEqual(result.status, status)

    def test_should_refuse_an_error_page(self) -> None:
        for status in (404, 500, 502):
            with mock.patch('requests.Session.get', _answers(status)):
                result = DeploymentProbe().check('https://myapp.test')

            self.assertFalse(result.ok, status)
            self.assertEqual(result.status, status)

    def test_should_say_nothing_answered_when_it_times_out(self) -> None:
        with mock.patch(
            'requests.Session.get',
            side_effect=requests.Timeout('too slow'),
        ):
            result = DeploymentProbe().check('https://myapp.test')

        self.assertFalse(result.ok)
        self.assertIsNone(result.status)
        self.assertIn('Nothing answered', result.reason)

    def test_should_not_read_the_body(self) -> None:
        # We want the status line. Reading a stranger's response into
        # memory is how a probe becomes a way to fill our disk.
        answer = _answers(200)
        with mock.patch('requests.Session.get', answer):
            DeploymentProbe().check('https://myapp.test')

        self.assertTrue(answer.call_args.kwargs['stream'])
        self.assertFalse(answer.call_args.kwargs['allow_redirects'])
        self.assertIn('timeout', answer.call_args.kwargs)

    def test_should_name_the_site_it_asks_for_though_it_dials_the_address(self) -> None:
        # Dialled at the address checked, the request would otherwise name that address, and a server hosting several
        # sites answers it with its default page: an empty 200 with none of the site's own headers.
        answer = _answers(200)
        with mock.patch('requests.Session.get', answer):
            DeploymentProbe().check('https://myapp.test:8443/path')

        self.assertEqual(answer.call_args.kwargs['headers']['Host'], 'myapp.test:8443')
