"""`UuidText` — telling a UUID from any other text."""

from __future__ import annotations

import uuid

from django.test import SimpleTestCase

from utils.uuid_text import UuidText


class UuidTextTests(SimpleTestCase):
    def test_should_accept_a_uuid_as_text_or_as_itself(self) -> None:
        ident = uuid.uuid4()

        self.assertEqual((UuidText.is_valid(str(ident)), UuidText.is_valid(ident)), (True, True))

    def test_should_refuse_anything_else(self) -> None:
        for value in ('nope', '', None, 42):
            with self.subTest(value=value):
                self.assertFalse(UuidText.is_valid(value))

    def test_should_match_the_same_uuid_however_it_is_written(self) -> None:
        ident = uuid.uuid4()

        self.assertTrue(UuidText.same(ident.hex.upper(), ident))
        self.assertFalse(UuidText.same(str(uuid.uuid4()), ident))
        self.assertFalse(UuidText.same('nope', None))
