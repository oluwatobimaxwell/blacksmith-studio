"""Reading a setting out of the environment.

The helpers exist because the hand-written spellings disagreed. These
pin the disagreements that cost something: a switch that reads `yes`
as off, and a default that is never reached because the deployment
injected an empty string over it.
"""

from __future__ import annotations

from unittest import mock

from django.test import SimpleTestCase

from config.settings.base.__utils__ import csv, flag, text, number


def _env(**values: str):
    return mock.patch.dict('os.environ', values, clear=True)


class GetEnvValueTests(SimpleTestCase):
    def test_should_read_what_is_set(self) -> None:
        with _env(SITE_URL='https://example.dev'):
            self.assertEqual(
                text('SITE_URL', 'https://fallback.dev'),
                'https://example.dev',
            )

    def test_should_fall_back_when_the_name_is_absent(self) -> None:
        with _env():
            self.assertEqual(text('SITE_URL', 'https://fallback.dev'),
                             'https://fallback.dev')

    def test_should_fall_back_when_the_value_is_empty(self) -> None:
        # The one that matters. `docker-stack.yml` passes optional
        # values as `${VAR:-}`, so a deployment that has not set one
        # hands the process an empty string — and `os.environ.get`
        # with a default returns that empty string rather than the
        # default. An install link addressed no App this way.
        with _env(SITE_URL=''):
            self.assertEqual(text('SITE_URL', 'https://fallback.dev'),
                             'https://fallback.dev')

    def test_should_fall_back_on_whitespace_alone(self) -> None:
        with _env(SITE_URL='   '):
            self.assertEqual(text('SITE_URL', 'https://fallback.dev'),
                             'https://fallback.dev')

    def test_should_trim_what_it_returns(self) -> None:
        # Typed into a deploy UI, where a trailing space is not a
        # different value.
        with _env(AI_PROVIDER=' deepseek\n'):
            self.assertEqual(text('AI_PROVIDER'), 'deepseek')

    def test_should_answer_empty_when_there_is_no_default(self) -> None:
        with _env():
            self.assertEqual(text('ANTHROPIC_API_KEY'), '')


class FlagTests(SimpleTestCase):
    def test_should_take_what_an_operator_would_type(self) -> None:
        for raw in ('1', 'true', 'TRUE', 'yes', ' on '):
            with self.subTest(raw=raw), _env(STANDUPS_ENABLED=raw):
                self.assertTrue(flag('STANDUPS_ENABLED'))
        for raw in ('0', 'false', 'No', 'off'):
            with self.subTest(raw=raw), _env(STANDUPS_ENABLED=raw):
                self.assertFalse(flag('STANDUPS_ENABLED', default=True))

    def test_should_keep_the_default_on_a_value_it_cannot_read(self) -> None:
        # `ENABLED=maybe` is a typo, and resolving it either way would
        # be inventing intent.
        with _env(STANDUPS_ENABLED='maybe'):
            self.assertTrue(flag('STANDUPS_ENABLED', default=True))


class NumberTests(SimpleTestCase):
    def test_should_keep_the_default_rather_than_fail_at_import(self) -> None:
        # Settings are read before logging exists, so a traceback here
        # lands where nobody is looking.
        with _env(EMAIL_TIMEOUT='soon'):
            self.assertEqual(number('EMAIL_TIMEOUT', 15), 15)


class CsvTests(SimpleTestCase):
    def test_should_drop_the_blanks_a_template_leaves(self) -> None:
        with _env(GITHUB_REDIRECT_URIS='a.dev, ,b.dev,'):
            self.assertEqual(
                csv('GITHUB_REDIRECT_URIS'), ['a.dev', 'b.dev'],
            )

    def test_should_fall_back_when_nothing_survives(self) -> None:
        with _env(GITHUB_REDIRECT_URIS=','):
            self.assertEqual(
                csv('GITHUB_REDIRECT_URIS', default=('fallback.dev',)),
                ['fallback.dev'],
            )
