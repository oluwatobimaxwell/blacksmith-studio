"""How Studio signs its calls to an app's backend, as the SDK checks them."""

from __future__ import annotations

from unittest import mock

from django.test import SimpleTestCase

from apps.studio_apps.models import AppBackend
from apps.studio_apps.proxying import BackendRequest, CallSignature, HttpBackendLink

# The same call's signature as the SDK's `call-signature.spec.ts` and the CLI's, so the three sign alike.
AGREED_SIGNATURE = '95bb1359eb8f3ec758dc60539b1e93b41dc38acd6691088c399a6604338b9858'


class CallSignatureTests(SimpleTestCase):
    def test_should_sign_the_agreed_call_as_the_sdk_does(self) -> None:
        signature = CallSignature.sign(
            'test-key',
            at='1766300000',
            method='post',
            path='/notes?x=1',
            body=b'{"a":1}',
            token='tok',
            project='p1',
            person='7',
        )

        self.assertEqual(signature, AGREED_SIGNATURE)

    def test_should_sign_a_call_as_sent_with_who_it_is_for(self) -> None:
        request = BackendRequest(
            method='POST',
            path='notes?x=1',
            timeout=5,
            headers={'X-Studio-Token': 'tok', 'X-Studio-Project': 'p1', 'X-Studio-Person': '7'},
            body=b'{"a":1}',
        )

        headers = CallSignature.headers('test-key', request, now=1766300000)

        self.assertEqual(headers['X-Studio-Time'], '1766300000')
        self.assertEqual(headers['X-Studio-Signature'], AGREED_SIGNATURE)
        self.assertEqual(headers['X-Studio-Person'], '7')

    def test_should_send_every_hosted_call_signed_with_the_backends_key(self) -> None:
        backend = AppBackend(endpoint='http://app-1:8766', secret_hash='h')
        request = BackendRequest(method='POST', path='studio/events', timeout=5, body=b'{}')

        with mock.patch('apps.studio_apps.proxying.http_backend_link.SandboxSession') as session:
            session.return_value.request.side_effect = RuntimeError('stop here')
            with self.assertRaises(RuntimeError):
                HttpBackendLink().send(backend, request)

        sent = session.return_value.request.call_args.kwargs['headers']
        at = sent['X-Studio-Time']
        expected = CallSignature.sign(
            backend.call_key, at=at, method='POST', path='/studio/events', body=b'{}', token='', project='', person=''
        )
        self.assertEqual(sent['X-Studio-Signature'], expected)
