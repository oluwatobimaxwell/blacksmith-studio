"""Tests for the system-provider key check.

The check exists to turn a silent deploy into a loud one, so what
matters is that it fires on the combination nobody notices — a provider
selected, its key empty — and stays quiet everywhere else.
"""

from __future__ import annotations

import os

from unittest import mock

from django.test import SimpleTestCase, override_settings

from apps.ai.checks import (
    check_system_provider_keys,
    is_production,
    provider_key_errors,
)


class SystemProviderKeyCheckTests(SimpleTestCase):
    def _run(self) -> list:
        return provider_key_errors()

    @override_settings(
        DEBUG=False,
        AI_PROVIDER='deepseek',
        DEEPSEEK_API_KEY='',
        REALTIME_PROVIDER='openai',
        OPENAI_API_KEY='sk-set',
    )
    def test_should_report_a_selected_provider_with_no_key(self) -> None:
        errors = self._run()

        self.assertEqual(len(errors), 1)
        self.assertEqual(errors[0].id, 'ai.E001')
        self.assertIn('DEEPSEEK_API_KEY', errors[0].msg)

    @override_settings(
        DEBUG=False,
        AI_PROVIDER='deepseek',
        DEEPSEEK_API_KEY='   ',
        REALTIME_PROVIDER='openai',
        OPENAI_API_KEY='sk-set',
    )
    def test_should_treat_whitespace_as_unset(self) -> None:
        """A key set to a blank string in a deploy UI reads as
        configured and behaves as missing."""
        self.assertEqual(len(self._run()), 1)

    @override_settings(
        DEBUG=False,
        AI_PROVIDER='deepseek',
        DEEPSEEK_API_KEY='sk-set',
        REALTIME_PROVIDER='xai',
        XAI_API_KEY='',
    )
    def test_should_check_the_voice_provider_too(self) -> None:
        """Chat and voice are selected separately, so one being
        configured says nothing about the other."""
        errors = self._run()

        self.assertEqual(len(errors), 1)
        self.assertIn('XAI_API_KEY', errors[0].msg)

    @override_settings(
        DEBUG=False,
        AI_PROVIDER='deepseek',
        DEEPSEEK_API_KEY='',
        REALTIME_PROVIDER='xai',
        XAI_API_KEY='',
    )
    def test_should_report_both_when_both_are_missing(self) -> None:
        self.assertEqual(len(self._run()), 2)

    @override_settings(
        DEBUG=False,
        AI_PROVIDER='deepseek',
        DEEPSEEK_API_KEY='sk-set',
        REALTIME_PROVIDER='openai',
        OPENAI_API_KEY='sk-set',
    )
    def test_should_stay_quiet_when_both_keys_are_set(self) -> None:
        self.assertEqual(self._run(), [])

    @override_settings(
        DEBUG=False,
        AI_PROVIDER='mystery',
        REALTIME_PROVIDER='openai',
        OPENAI_API_KEY='sk-set',
    )
    def test_should_leave_an_unknown_vendor_to_the_registry(self) -> None:
        """The provider registry raises on an unknown vendor with the
        list of what it knows. A second, worse version of that message
        here would only get out of date."""
        self.assertEqual(self._run(), [])


@override_settings(
    AI_PROVIDER='deepseek',
    DEEPSEEK_API_KEY='',
    REALTIME_PROVIDER='xai',
    XAI_API_KEY='',
)
class RegisteredCheckTests(SimpleTestCase):
    """Where the check applies, which is the half that broke CI.

    An earlier version gated on `DEBUG`. Development leaves it false
    unless somebody sets `DJANGO_DEBUG`, so CI looked exactly like
    production and every run failed on a system check before a single
    test executed.
    """

    def test_should_stay_quiet_outside_production(self) -> None:
        with mock.patch.dict(os.environ, {'DJANGO_ENV': 'development'}):
            self.assertEqual(check_system_provider_keys(app_configs=None), [])

    def test_should_stay_quiet_when_the_env_is_unset(self) -> None:
        """`config/settings/__init__.py` defaults to development, so
        this must too — the two disagreeing is how a laptop starts
        failing on secrets it does not need."""
        with mock.patch.dict(os.environ, {}, clear=True):
            self.assertFalse(is_production())
            self.assertEqual(check_system_provider_keys(app_configs=None), [])

    def test_should_report_in_production(self) -> None:
        with mock.patch.dict(os.environ, {'DJANGO_ENV': 'production'}):
            self.assertEqual(len(check_system_provider_keys(app_configs=None)), 2)
