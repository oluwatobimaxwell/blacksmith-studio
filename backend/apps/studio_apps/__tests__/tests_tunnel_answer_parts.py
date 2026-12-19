"""Answers the CLI sends in parts, joined back into one."""

from __future__ import annotations

from django.test import SimpleTestCase

from apps.studio_apps.tunnel import TunnelAnswerParts


class TunnelAnswerPartsTests(SimpleTestCase):
    def test_should_pass_an_answer_in_one_message_as_it_is(self) -> None:
        answer = {'id': 'r1', 'status': 200, 'body': 'aGk='}

        self.assertEqual(TunnelAnswerParts().joined(answer), answer)

    def test_should_hold_parts_until_the_last_then_join_them_in_order(self) -> None:
        parts = TunnelAnswerParts()

        self.assertIsNone(parts.joined({'id': 'r1', 'body': 'aGVs', 'parts': 2}))
        joined = parts.joined({'id': 'r1', 'status': 200, 'body': 'bG8=', 'parts': 2})

        self.assertEqual(joined['body'], 'aGVsbG8=')
        self.assertEqual(parts.bodies, {})

    def test_should_answer_too_big_for_an_answer_in_too_many_parts(self) -> None:
        parts = TunnelAnswerParts()

        joined = parts.joined({'id': 'r1', 'status': 200, 'body': 'x', 'parts': TunnelAnswerParts.MOST + 1})

        self.assertEqual((joined['id'], joined['status']), ('r1', 413))
        self.assertEqual(parts.bodies, {})
