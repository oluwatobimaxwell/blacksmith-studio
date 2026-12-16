"""A Sentry DSN saved in the setup wizard starts reporting without a restart."""

from __future__ import annotations

from unittest import mock

from django.test import SimpleTestCase, override_settings

from utils.sentry_reporting import SentryReporting


@override_settings(SENTRY_DSN='')
class SavedSentryTests(SimpleTestCase):
    def setUp(self) -> None:
        tried = mock.patch.object(SentryReporting, '_tried_saved', False)
        tried.start()
        self.addCleanup(tried.stop)
        self.start = mock.patch.object(SentryReporting, 'start').start()
        self.addCleanup(mock.patch.stopall)

    def test_should_start_once_with_a_saved_dsn(self) -> None:
        with mock.patch('utils.instance.InstanceValues.get', return_value='https://key@sentry.example/1'):
            SentryReporting.start_saved()
            SentryReporting.start_saved()
        self.start.assert_called_once()
        self.assertEqual(self.start.call_args.kwargs['dsn'], 'https://key@sentry.example/1')

    def test_should_not_start_without_one(self) -> None:
        with mock.patch('utils.instance.InstanceValues.get', return_value=''):
            SentryReporting.start_saved()
        self.start.assert_not_called()

    @override_settings(SENTRY_DSN='https://env@sentry.example/2')
    def test_should_leave_the_environments_dsn_alone(self) -> None:
        with mock.patch('utils.instance.InstanceValues.get', return_value='https://key@sentry.example/1'):
            SentryReporting.start_saved()
        self.start.assert_not_called()
