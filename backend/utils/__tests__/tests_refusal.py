"""A refusal keeps the sentence it was given, for a view to show."""

from __future__ import annotations

from django.test import SimpleTestCase

from utils.refusal import Refusal


class RefusalTests(SimpleTestCase):
    def test_should_keep_its_sentence_as_said(self) -> None:
        refusal = Refusal('This ticket is closed.')

        self.assertEqual((refusal.said, str(refusal)), ('This ticket is closed.', 'This ticket is closed.'))
