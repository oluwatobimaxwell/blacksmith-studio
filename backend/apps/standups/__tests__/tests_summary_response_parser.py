"""`SummaryResponseParser` — tolerant JSON extraction into a draft."""

from __future__ import annotations

from django.test import SimpleTestCase

from apps.ai.framework.models.providers.base import ProviderResponse

from apps.standups.services.summary.response_parser import SummaryResponseParser


def _response(text: str) -> ProviderResponse:
    return ProviderResponse(
        content_blocks=[{'type': 'text', 'text': text}],
        stop_reason='end_turn',
        input_tokens=1,
        output_tokens=1,
    )


class SummaryResponseParserTests(SimpleTestCase):
    def setUp(self) -> None:
        self.parser = SummaryResponseParser()

    def test_should_parse_a_fenced_json_object(self) -> None:
        draft = self.parser.parse(_response(
            'here you go\n```json\n'
            '{"shipped": "Merged the login PR", "blocked": "", "next_up": "QA"}'
            '\n```',
        ))
        self.assertEqual(draft.shipped, 'Merged the login PR')
        self.assertEqual(draft.next_up, 'QA')

    def test_should_parse_a_bare_object_without_a_fence(self) -> None:
        draft = self.parser.parse(_response(
            '{"shipped": "Wrote tests", "blocked": "flaky CI", "next_up": ""}',
        ))
        self.assertEqual(draft.blocked, 'flaky CI')

    def test_should_reject_empty_shipped(self) -> None:
        with self.assertRaises(ValueError):
            self.parser.parse(_response('{"shipped": "", "next_up": "x"}'))
