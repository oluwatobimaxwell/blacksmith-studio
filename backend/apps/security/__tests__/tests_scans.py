"""Asking for scans, running one, and matching its findings with earlier ones."""

from __future__ import annotations

from datetime import timedelta
from unittest.mock import MagicMock, patch

from django.test import TestCase
from django.utils import timezone

from apps.github.signals import push_received
from apps.sprints.services.__tests__._factories import seed_project, seed_user

from apps.security.enums import FindingStatus, ScanSchedule, ScanStatus, ScanTrigger
from apps.security.exceptions import ScannerBusy, ScannerError
from apps.security.services.security_scans import NO_ROOM
from apps.security.models import SecurityFinding, SecurityScan, SecuritySettings
from apps.security.services import FindingMerge, GitleaksReport, OsvReport, SecurityScans
from apps.security.__tests__._fixtures import KICS, LEAKS, OSV, TREE

DELAY = 'apps.security.tasks.run_security_scan.apply_async'


def _project(repo: str = 'acme/app'):
    project = seed_project(seed_user())
    project.repo_full_name = repo
    project.save(update_fields=['repo_full_name'])
    return project


class RequestTests(TestCase):
    def test_should_keep_one_scan_per_project_at_a_time(self) -> None:
        project = _project()
        with patch(DELAY), self.captureOnCommitCallbacks(execute=True):
            first = SecurityScans().request(project, trigger=ScanTrigger.MANUAL)
            second = SecurityScans().request(project, trigger=ScanTrigger.MANUAL)

        self.assertEqual(first, second)
        self.assertEqual(SecurityScan.objects.count(), 1)

    def test_should_not_scan_a_project_with_no_repository(self) -> None:
        self.assertIsNone(SecurityScans().request(_project(repo=''), trigger=ScanTrigger.MANUAL))

    def test_should_leave_out_a_project_whose_scans_are_off_unless_asked_by_hand(self) -> None:
        project = _project()
        SecuritySettings.objects.create(project=project, scan_on_push=False, schedule=ScanSchedule.OFF)

        with patch(DELAY):
            self.assertIsNone(SecurityScans().request(project, trigger=ScanTrigger.NIGHTLY))
            self.assertIsNone(SecurityScans().request(project, trigger=ScanTrigger.PUSH))
            self.assertIsNotNone(SecurityScans().request(project, trigger=ScanTrigger.MANUAL))

    def test_should_scan_a_weekly_project_on_the_night_a_week_after_its_last_scheduled_scan(self) -> None:
        project = _project()
        SecuritySettings.objects.create(project=project, schedule=ScanSchedule.WEEKLY)
        last = SecurityScan.objects.create(project=project, trigger=ScanTrigger.NIGHTLY, status=ScanStatus.DONE)

        with patch(DELAY):
            self.assertIsNone(SecurityScans().request(project, trigger=ScanTrigger.NIGHTLY))
            SecurityScan.objects.filter(pk=last.pk).update(created_at=timezone.now() - timedelta(days=7))
            self.assertIsNotNone(SecurityScans().request(project, trigger=ScanTrigger.NIGHTLY))

    def test_should_scan_on_a_push_to_the_default_branch_only(self) -> None:
        _project(repo='Acme/App')
        with patch(DELAY):
            push_received.send(sender=None, repo_full_name='acme/app', ref='refs/heads/feature', default_branch='main', after='b' * 40, message='', author='')
            self.assertFalse(SecurityScan.objects.exists())
            push_received.send(sender=None, repo_full_name='acme/app', ref='refs/heads/main', default_branch='main', after='b' * 40, message='', author='')

        self.assertEqual(SecurityScan.objects.get().trigger, ScanTrigger.PUSH)


class RunTests(TestCase):
    def _box(self, *, ecosystems_found: bool = True):
        box = MagicMock()
        box.__enter__.return_value = box
        box.clone.return_value = 'c' * 40
        box.versions.return_value = {'osv-scanner': '2.7.1'}
        box.files.return_value = ['requirements.txt'] if ecosystems_found else ['README.md']
        box.scan_secrets.return_value = LEAKS
        box.scan_packages.return_value = OSV
        box.scan_config.return_value = KICS
        return box

    def test_should_keep_what_a_scan_found_and_say_how_many(self) -> None:
        scan = SecurityScan.objects.create(project=_project(), trigger=ScanTrigger.MANUAL)
        with patch('apps.security.services.security_scans.ScannerBox', return_value=self._box()), \
                patch('apps.security.services.security_scans.OsvMirror.read_urls', return_value={'PyPI': 'https://bucket/x'}):
            SecurityScans().run(scan)

        scan.refresh_from_db()
        self.assertEqual((scan.status, scan.commit_sha, scan.counts['new']), (ScanStatus.DONE, 'c' * 40, 5))
        self.assertEqual(SecurityFinding.objects.filter(project=scan.project, kind='config').count(), 2)
        self.assertEqual(scan.project_map['areas'], [{'path': '', 'files': 1, 'spots': [{'path': 'requirements.txt', 'kind': 'packages'}]}])
        self.assertEqual(scan.project_map['environments'], [])

    def test_should_fail_with_the_reason_in_words(self) -> None:
        scan = SecurityScan.objects.create(project=_project(), trigger=ScanTrigger.MANUAL)
        box = self._box()
        box.clone.side_effect = ScannerError('The code could not be copied in.')
        with patch('apps.security.services.security_scans.ScannerBox', return_value=box):
            SecurityScans().run(scan)

        scan.refresh_from_db()
        self.assertEqual((scan.status, scan.message), (ScanStatus.FAILED, 'The code could not be copied in.'))

    def test_should_wait_rather_than_fail_when_no_machine_has_room_until_its_last_try(self) -> None:
        scan = SecurityScan.objects.create(project=_project(), trigger=ScanTrigger.NIGHTLY)
        with patch('apps.security.services.security_scans.ScannerBox', side_effect=ScannerBusy()):
            with self.assertRaises(ScannerBusy):
                SecurityScans().run(scan, last_try=False)
            scan.refresh_from_db()
            self.assertEqual((scan.status, scan.started_at), (ScanStatus.QUEUED, None))

            SecurityScans().run(scan)

        scan.refresh_from_db()
        self.assertEqual((scan.status, scan.message), (ScanStatus.FAILED, NO_ROOM))


class MergeTests(TestCase):
    def setUp(self) -> None:
        self.project = _project()
        self.found = OsvReport(TREE).findings(OSV) + GitleaksReport(TREE).findings(LEAKS)

    def _scan(self) -> SecurityScan:
        return SecurityScan.objects.create(project=self.project, trigger=ScanTrigger.NIGHTLY)

    def test_should_fix_what_a_later_scan_no_longer_sees(self) -> None:
        FindingMerge().apply(self._scan(), self.found, tools={'osv-scanner', 'gitleaks'})

        counts = FindingMerge().apply(self._scan(), self.found[2:], tools={'osv-scanner', 'gitleaks'})

        self.assertEqual(counts, {'new': 0, 'seen': 1, 'fixed': 2, 'open': 1})
        self.assertEqual(SecurityFinding.objects.filter(status=FindingStatus.FIXED).count(), 2)

    def test_should_not_fix_what_a_tool_that_did_not_run_found(self) -> None:
        FindingMerge().apply(self._scan(), self.found, tools={'osv-scanner', 'gitleaks'})

        counts = FindingMerge().apply(self._scan(), self.found[2:], tools={'gitleaks'})

        self.assertEqual(counts['fixed'], 0)

    def test_should_keep_a_muted_finding_muted_and_reopen_a_fixed_one_that_returns(self) -> None:
        FindingMerge().apply(self._scan(), self.found, tools={'osv-scanner', 'gitleaks'})
        SecurityFinding.objects.filter(kind='secret').update(status=FindingStatus.MUTED)
        FindingMerge().apply(self._scan(), [], tools={'osv-scanner', 'gitleaks'})

        FindingMerge().apply(self._scan(), self.found, tools={'osv-scanner', 'gitleaks'})

        self.assertEqual(SecurityFinding.objects.get(kind='secret').status, FindingStatus.MUTED)
        self.assertEqual(SecurityFinding.objects.filter(kind='dependency', status=FindingStatus.OPEN).count(), 2)
