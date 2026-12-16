"""`InstanceChecks`: one registry of checks, each with its group, kind,
finding and fix, run within time limits."""

from __future__ import annotations

import time
from io import StringIO
from unittest import mock

from django.core.management import call_command
from django.test import TestCase, override_settings

from apps.instance.services.checks import (
    CheckContext,
    CheckGroup,
    CheckKind,
    CheckStatus,
    InstanceChecks,
)
from apps.instance.services.checks.check_finding import CheckFinding
from apps.instance.services.checks.database_check import DatabaseCheck
from apps.instance.services.checks.instance_check import InstanceCheck
from apps.instance.services.checks.site_address_check import SiteAddressCheck
from apps.instance.services.checks.vector_extension_check import VectorExtensionCheck
from apps.instance.services.checks.workers_check import WorkersCheck

SAFE_SECRET = 'x' * 50


class SlowCheck(InstanceCheck):
    key = 'slow'
    title = 'Slow'
    group = CheckGroup.SEARCH
    kind = CheckKind.RECOMMENDED
    timeout = 0.2

    def run(self, context):
        time.sleep(2)
        return CheckFinding.passed('Too late.')


class BrokenCheck(InstanceCheck):
    key = 'broken'
    title = 'Broken'
    group = CheckGroup.DATABASE
    kind = CheckKind.REQUIRED

    def run(self, context):
        raise RuntimeError('boom')


class InstanceChecksRunnerTests(TestCase):
    def test_should_report_a_check_past_its_time_limit_as_failed(self) -> None:
        with mock.patch.object(InstanceChecks, 'CHECKS', (SlowCheck,)):
            started = time.monotonic()
            [result] = InstanceChecks().run()
        self.assertLess(time.monotonic() - started, 1.5)
        self.assertEqual(result.status, CheckStatus.FAILED)

    def test_should_report_a_crashed_check_as_failed_with_a_fix(self) -> None:
        with mock.patch.object(InstanceChecks, 'CHECKS', (BrokenCheck,)):
            [result] = InstanceChecks().run()
        self.assertEqual(result.status, CheckStatus.FAILED)
        self.assertTrue(result.blocks_setup)
        self.assertNotIn('boom', result.finding)

    def test_should_run_only_the_kind_asked_for(self) -> None:
        with mock.patch.object(InstanceChecks, 'CHECKS', (SlowCheck, BrokenCheck)):
            results = InstanceChecks().run(kind=CheckKind.REQUIRED)
        self.assertEqual([result.key for result in results], ['broken'])

    def test_should_run_only_the_checks_named(self) -> None:
        with mock.patch.object(InstanceChecks, 'CHECKS', (SlowCheck, BrokenCheck)):
            results = InstanceChecks().run(keys=('slow',))
        self.assertEqual([result.key for result in results], ['slow'])

    @override_settings(SECRET_KEY=SAFE_SECRET, DEBUG=False, FIELD_ENCRYPTION_KEY='k')
    def test_should_pass_the_server_settings_of_a_set_up_server(self) -> None:
        results = {result.key: result for result in InstanceChecks().run(kind=CheckKind.REQUIRED)}
        for key in ('secret_key', 'encryption_key', 'debug'):
            with self.subTest(key=key):
                self.assertEqual(results[key].status, CheckStatus.PASSED)


@override_settings(SITE_URL='https://api.acme.dev', TEAM_APP_URL='https://studio.acme.dev')
class SiteAddressCheckTests(TestCase):
    def test_should_pass_when_the_browser_used_the_instances_address(self) -> None:
        found = SiteAddressCheck().run(CheckContext(request_host='studio.acme.dev'))
        self.assertEqual(found.status, CheckStatus.PASSED)

    def test_should_fail_when_the_browser_used_another_address(self) -> None:
        found = SiteAddressCheck().run(CheckContext(request_host='203.0.113.9:8080'))
        self.assertEqual(found.status, CheckStatus.FAILED)
        self.assertIn('203.0.113.9', found.finding)


class CheckInstanceCommandTests(TestCase):
    def test_should_exit_with_an_error_when_a_required_check_fails(self) -> None:
        out = StringIO()
        with mock.patch.object(InstanceChecks, 'CHECKS', (BrokenCheck,)):
            with self.assertRaises(SystemExit) as stopped:
                call_command('check_instance', '--required', stdout=out)
        self.assertEqual(stopped.exception.code, 1)
        self.assertIn('[FAIL] Database: Broken.', out.getvalue())

    def test_should_run_only_the_checks_named_on_the_command_line(self) -> None:
        out = StringIO()
        with mock.patch.object(InstanceChecks, 'CHECKS', (SlowCheck, BrokenCheck)):
            call_command('check_instance', '--only', 'slow', '--json', stdout=out)
        self.assertIn('"key": "slow"', out.getvalue())
        self.assertNotIn('"key": "broken"', out.getvalue())

    def test_should_finish_cleanly_with_only_warnings(self) -> None:
        out = StringIO()
        with mock.patch.object(InstanceChecks, 'CHECKS', (SlowCheck,)):
            call_command('check_instance', '--json', stdout=out)
        self.assertIn('"key": "slow"', out.getvalue())


class VectorExtensionCheckTests(TestCase):
    def test_should_pass_where_the_extension_can_be_turned_on(self) -> None:
        found = VectorExtensionCheck().run(CheckContext())
        self.assertEqual(found.status, CheckStatus.PASSED)

    def test_should_fail_with_a_fix_when_the_user_may_not_turn_it_on(self) -> None:
        with mock.patch.object(VectorExtensionCheck, '_can_enable', return_value=False):
            found = VectorExtensionCheck().run(CheckContext())
        self.assertEqual(found.status, CheckStatus.FAILED)
        self.assertIn('CREATE EXTENSION vector', found.fix)


class DatabaseCheckTests(TestCase):
    def test_should_say_it_could_not_connect_without_the_error(self) -> None:
        from django.db import OperationalError, connection

        with mock.patch.object(connection, 'ensure_connection', side_effect=OperationalError('password authentication failed for user "x"')):
            found = DatabaseCheck().run(CheckContext())
        self.assertEqual(found.status, CheckStatus.FAILED)
        self.assertEqual(found.finding, 'Could not connect to the database.')


class WorkersCheckTests(TestCase):
    def _run(self, served: list[str]):
        answered = {'worker@host': [{'name': name} for name in served]}
        with mock.patch('apps.instance.services.checks.workers_check.celery_app') as app:
            app.control.inspect.return_value.active_queues.return_value = answered
            return WorkersCheck().run(CheckContext())

    def test_should_pass_when_every_queue_has_a_worker(self) -> None:
        self.assertEqual(self._run(['celery', 'codebase', 'reply', 'transfer']).status, CheckStatus.PASSED)

    def test_should_name_the_services_to_start_for_the_queues_nobody_takes(self) -> None:
        found = self._run(['celery', 'codebase'])
        self.assertEqual(found.status, CheckStatus.FAILED)
        self.assertIn('docker compose up -d replies transfer', found.fix)
