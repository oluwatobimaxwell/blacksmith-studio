"""A reply the provider refused reaches the person as a plain sentence; its own words, with links and ids, are logged."""

from __future__ import annotations

from django.test import SimpleTestCase

from services.claude_code.server.__tests__.sdk_message_fakes import SdkMessageFakes
from services.claude_code.server.events import RESULT, TEXT, AgentEvent
from services.claude_code.server.provider_error import ProviderError

LOGGER = 'services.claude_code.server.provider_error'
PICTURE_REFUSAL = (
    'API Error: 400 messages.0.content.3: Failed to download image from '
    'https://api.example.com/chat-pictures/abc:signed (request_id: 737f733f)'
)


class ProviderErrorTests(SimpleTestCase):
    def test_should_tell_the_person_a_picture_could_not_be_opened_without_the_providers_words(self) -> None:
        with self.assertLogs(LOGGER, 'WARNING') as logged:
            [event] = AgentEvent.of(SdkMessageFakes.assistant(PICTURE_REFUSAL))

        self.assertEqual((event.kind, event.detail['text']), (TEXT, ProviderError.PICTURE))
        self.assertIn('request_id: 737f733f', logged.output[0])

    def test_should_say_the_same_in_the_replys_result(self) -> None:
        with self.assertLogs(LOGGER, 'WARNING'):
            [event] = AgentEvent.of(SdkMessageFakes.result(PICTURE_REFUSAL))

        self.assertEqual((event.kind, event.detail['text']), (RESULT, ProviderError.PICTURE))

    def test_should_say_what_the_provider_meant(self) -> None:
        cases = {
            'API Error: 429 {"type":"rate_limit_error"}': ProviderError.BUSY,
            'API Error: 400 {"type":"invalid_request_error","message":"prompt is too long"}': ProviderError.OTHER,
        }
        for refusal, sentence in cases.items():
            with self.subTest(refusal=refusal), self.assertLogs(LOGGER):
                self.assertEqual(ProviderError.for_person(refusal), sentence)

    def test_should_mark_a_refusal_trying_again_may_get_past(self) -> None:
        with self.assertLogs(LOGGER, 'WARNING'):
            [busy] = AgentEvent.of(SdkMessageFakes.result('API Error: 529 {"type":"overloaded_error"}'))
            [picture] = AgentEvent.of(SdkMessageFakes.result(PICTURE_REFUSAL))
        [said] = AgentEvent.of(SdkMessageFakes.result('Done: every case passed.'))

        self.assertEqual([busy.detail['refused'], picture.detail['refused'], said.detail['refused']], [True, False, False])

    def test_should_leave_what_the_agent_said_as_it_is(self) -> None:
        said = 'The API error came from a missing header, fixed in views.py.'

        [event] = AgentEvent.of(SdkMessageFakes.assistant(said))

        self.assertEqual(event.detail['text'], said)
