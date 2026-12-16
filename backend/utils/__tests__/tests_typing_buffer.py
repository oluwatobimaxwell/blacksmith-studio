"""What an agent is writing, sent as it grows: whole each time, never
faster than a reader can see, and put away once it is finished."""

from __future__ import annotations

from django.test import SimpleTestCase

from utils.typing_buffer import TypingBuffer


class TypingBufferTests(SimpleTestCase):
    def _buffer(self):
        sent: list[str] = []
        now = [0.0]
        return TypingBuffer(sent.append, clock=lambda: now[0]), sent, now

    def test_should_send_the_first_words_at_once(self) -> None:
        buffer, sent, _ = self._buffer()

        buffer.add('I ')

        self.assertEqual(sent, ['I '])

    def test_should_hold_words_that_arrive_too_soon_and_send_them_whole_later(self) -> None:
        buffer, sent, now = self._buffer()

        buffer.add('I ')
        buffer.add('will ')
        now[0] = 0.3
        buffer.add('reuse')

        self.assertEqual(sent, ['I ', 'I will reuse'])

    def test_should_start_afresh_after_a_paragraph_is_finished(self) -> None:
        buffer, sent, _ = self._buffer()

        buffer.add('First.')
        buffer.reset()
        buffer.add('Second')

        self.assertEqual(sent, ['First.', '', 'Second'])

    def test_should_not_clear_what_was_never_shown(self) -> None:
        buffer, sent, _ = self._buffer()

        buffer.reset()

        self.assertEqual(sent, [])

    def test_should_send_only_the_tail_of_a_paragraph_that_runs_on(self) -> None:
        buffer, sent, _ = self._buffer()

        buffer.add('x' * (TypingBuffer.MAX_CHARS + 50))

        self.assertEqual(len(sent[0]), TypingBuffer.MAX_CHARS)

    def test_should_send_the_whole_text_when_asked_to(self) -> None:
        sent: list[str] = []
        buffer = TypingBuffer(sent.append, max_chars=None)

        buffer.add('x' * (TypingBuffer.MAX_CHARS + 50))

        self.assertEqual(len(sent[0]), TypingBuffer.MAX_CHARS + 50)
