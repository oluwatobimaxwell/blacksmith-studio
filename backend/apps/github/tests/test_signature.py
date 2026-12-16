from __future__ import annotations

import hashlib
import hmac

from django.test import SimpleTestCase

from apps.github.services.signature import SignatureError, SignatureVerifier


def _sign(body: bytes, secret: str) -> str:
    return 'sha256=' + hmac.new(
        secret.encode(), body, hashlib.sha256,
    ).hexdigest()


class SignatureVerifierTests(SimpleTestCase):
    def test_accepts_matching_signature(self) -> None:
        body = b'{"ok":true}'
        secret = 'whsec_abc'
        SignatureVerifier(secret).verify(body, _sign(body, secret))

    def test_rejects_mismatched_signature(self) -> None:
        body = b'{"ok":true}'
        with self.assertRaises(SignatureError):
            SignatureVerifier('whsec_abc').verify(body, _sign(body, 'wrong'))

    def test_rejects_missing_header(self) -> None:
        with self.assertRaises(SignatureError):
            SignatureVerifier('whsec_abc').verify(b'{}', None)

    def test_rejects_malformed_header(self) -> None:
        with self.assertRaises(SignatureError):
            SignatureVerifier('whsec_abc').verify(b'{}', 'sha1=abc')

    def test_rejects_when_secret_missing(self) -> None:
        with self.assertRaises(SignatureError):
            SignatureVerifier('').verify(b'{}', 'sha256=abc')
