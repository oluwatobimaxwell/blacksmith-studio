"""Values sealed at rest, and refused when the seal is wrong."""

from __future__ import annotations

from cryptography.fernet import Fernet
from django.test import SimpleTestCase, override_settings

from utils.secret_box import SecretBox, SecretBoxError


class SecretBoxTests(SimpleTestCase):
    def test_should_open_what_it_sealed(self) -> None:
        box = SecretBox()

        self.assertEqual(box.open(box.seal('sk_test_1')), 'sk_test_1')

    def test_should_not_keep_the_value_readable(self) -> None:
        self.assertNotIn('sk_test_1', SecretBox().seal('sk_test_1'))

    def test_should_refuse_a_value_sealed_with_another_key(self) -> None:
        sealed = SecretBox(Fernet.generate_key().decode()).seal('x')

        with self.assertRaises(SecretBoxError):
            SecretBox().open(sealed)

    @override_settings(FIELD_ENCRYPTION_KEY=Fernet.generate_key().decode())
    def test_should_use_the_configured_key(self) -> None:
        box = SecretBox()

        self.assertEqual(box.open(box.seal('y')), 'y')
