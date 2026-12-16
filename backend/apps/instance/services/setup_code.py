"""`SetupCode`: what proves the person setting up an instance is its owner.

A fresh instance on a public address could be claimed by whoever opens it
first. The installer runs `manage.py setup_code` once the instance is up and
prints the code with the address; only its hash is saved, and running it
again replaces it.
"""

from __future__ import annotations

import hashlib
import hmac
import secrets

from apps.instance.models import InstanceSettings

ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
GROUPS = 3
GROUP_LENGTH = 4


class SetupCode:
    @staticmethod
    def hash(code: str) -> str:
        """SHA-256 of the code in capitals without dashes or spaces, in hex."""
        normal = ''.join(code.split()).replace('-', '').upper()
        return hashlib.sha256(normal.encode('utf-8')).hexdigest()

    @classmethod
    def issue(cls) -> str:
        """A new code, replacing any before it. Only its hash is kept."""
        code = '-'.join(
            ''.join(secrets.choice(ALPHABET) for _ in range(GROUP_LENGTH)) for _ in range(GROUPS)
        )
        row = InstanceSettings.load()
        row.setup_code_hash = cls.hash(code)
        row.save(update_fields=['setup_code_hash', 'updated_at'])
        return code

    @classmethod
    def matches(cls, code: str) -> bool:
        expected = cls._expected_hash()
        return bool(expected and code) and hmac.compare_digest(cls.hash(code), expected)

    @staticmethod
    def _expected_hash() -> str:
        return InstanceSettings.objects.filter(singleton=True).values_list('setup_code_hash', flat=True).first() or ''
