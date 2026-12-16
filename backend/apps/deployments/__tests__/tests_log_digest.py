"""A log made short for a teammate: narrowed, its times cut, its repeats folded."""

from __future__ import annotations

from django.test import SimpleTestCase

from apps.deployments.services.log_digest import LogDigest

HEALTH = [f'backend-1  | 2026-11-21T18:12:{second:02d}.12Z INFO: 127.0.0.1:{50000 + second} - "GET /health/ HTTP/1.1" 200 OK' for second in range(10, 15)]


class LogDigestTests(SimpleTestCase):
    def test_should_fold_a_line_printed_again_and_again_and_cut_its_time(self) -> None:
        shown, repeats = LogDigest().lines([*HEALTH, 'backend-1  | 2026-11-21T18:12:20Z ERROR: boom'])

        self.assertEqual(repeats, 4)
        self.assertEqual(shown, ['18:12:10 backend | INFO: 127.0.0.1:50010 - "GET /health/ HTTP/1.1" 200 OK  (×5)', '18:12:20 backend | ERROR: boom'])

    def test_should_keep_errors_alone_or_lines_holding_a_word(self) -> None:
        raw = [*HEALTH, 'relay-1  | Traceback (most recent call last):', 'relay-1  | connected to db']

        self.assertEqual(LogDigest(errors_only=True).lines(raw)[0], ['relay | Traceback (most recent call last):'])
        self.assertEqual(LogDigest(search='DB').lines(raw)[0], ['relay | connected to db'])

    def test_should_say_what_it_left_out_and_when_nothing_matches(self) -> None:
        self.assertTrue(LogDigest(last=1).text(HEALTH).startswith('(1 line, 4 repeats folded)'))
        self.assertEqual(LogDigest(errors_only=True).text(HEALTH), 'No line matches.')
