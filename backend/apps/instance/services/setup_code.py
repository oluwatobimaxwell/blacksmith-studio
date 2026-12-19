"""`SetupCode`: what proves the person setting up an instance is its owner.

A fresh instance on a public address could be claimed by whoever opens it
first. The installer runs `manage.py setup_code` once the instance is up and
prints the code with the address; only its hash is saved, and running it
again replaces it.
"""

from __future__ import annotations

import hashlib
import hmac

from apps.instance.models import InstanceSettings
from utils.short_code import ShortCode

CODE = ShortCode('ABCDEFGHJKLMNPQRSTUVWXYZ23456789', groups=3, group_length=4)


class SetupCode:
    @staticmethod
    def hash(code: str) -> str:
        """SHA-256 of the code in capitals without dashes or spaces, in hex."""
        return hashlib.sha256(ShortCode.normal(code).encode('utf-8')).hexdigest()

    @classmethod
    def issue(cls) -> str:
        """A new code, replacing any before it. Only its hash is kept."""
        code = CODE.new()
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
