from __future__ import annotations

import hashlib
import hmac

__all__ = ['SignatureVerifier', 'SignatureError']


class SignatureError(Exception):
    DETAIL = 'The signature does not match.'


class SignatureVerifier:
    def __init__(self, secret: str) -> None:
        self._secret = secret

    def verify(self, raw_body: bytes, header: str | None) -> None:
        if not self._secret:
            raise SignatureError('Webhook secret not configured.')
        if not header:
            raise SignatureError('Missing X-Hub-Signature-256 header.')
        if not header.startswith('sha256='):
            raise SignatureError('Malformed signature header.')

        expected = hmac.new(
            self._secret.encode('utf-8'),
            raw_body,
            hashlib.sha256,
        ).hexdigest()
        if not hmac.compare_digest(expected, header[len('sha256='):]):
            raise SignatureError('Signature mismatch.')
