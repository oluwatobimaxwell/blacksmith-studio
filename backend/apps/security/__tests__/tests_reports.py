"""What the scanners report, as findings."""

from __future__ import annotations

from django.test import SimpleTestCase

from apps.security.services import GitleaksReport, KicsReport, LockfileEcosystems, OsvReport
from apps.security.services.scanner_box import WORKDIR
from apps.security.__tests__._fixtures import KICS, LEAKS, OSV, TREE


class OsvReportTests(SimpleTestCase):
    def test_should_make_one_finding_per_advisory_group_with_its_package_and_fix(self) -> None:
        first, second = OsvReport(TREE).findings(OSV)

        self.assertEqual((first.rule, first.severity, first.title), ('GHSA-xpfp-f569-q3p2', 'critical', 'SQL injection in QuerySet.order_by'))
        self.assertEqual(first.location['path'], 'backend/requirements.txt')
        self.assertEqual(first.location['fixed_in'], ['3.2.5'])
        self.assertEqual(second.severity, 'medium')

    def test_should_keep_a_finding_across_an_upgrade_that_is_still_vulnerable(self) -> None:
        upgraded = OSV.replace('"3.2.0"', '"3.2.1"')

        self.assertEqual(OsvReport(TREE).findings(OSV)[0].fingerprint, OsvReport(TREE).findings(upgraded)[0].fingerprint)


class GitleaksReportTests(SimpleTestCase):
    def test_should_say_where_a_secret_was_committed_and_never_keep_it(self) -> None:
        (leak,) = GitleaksReport(TREE).findings(LEAKS)

        self.assertEqual((leak.kind, leak.severity, leak.location['path'], leak.location['line']), ('secret', 'high', 'settings.py', 2))
        self.assertNotIn('REDACTED', repr(leak))


class LockfileEcosystemsTests(SimpleTestCase):
    def test_should_find_each_ecosystem_a_repository_locks(self) -> None:
        found = LockfileEcosystems.of(['frontend/package-lock.json', 'backend/requirements-dev.txt', 'README.md', 'go.mod'])

        self.assertEqual(found, ['Go', 'PyPI', 'npm'])


class KicsReportTests(SimpleTestCase):
    def test_should_make_one_finding_per_setting_with_where_it_is_and_how_to_fix_it(self) -> None:
        compose, dockerfile = KicsReport(TREE, WORKDIR).findings(KICS)

        self.assertEqual((compose.kind, compose.severity, compose.title), ('config', 'high', 'Privileged Containers Enabled'))
        self.assertEqual((compose.location['path'], compose.location['line']), ('infra/docker-compose.yml', 4))
        self.assertEqual(compose.location['fix'], 'Docker compose file to have privileged false')
        self.assertEqual(dockerfile.location['path'], 'Dockerfile')

    def test_should_leave_out_what_other_people_wrote(self) -> None:
        paths = [finding.location['path'] for finding in KicsReport(TREE, WORKDIR).findings(KICS)]

        self.assertNotIn('web/node_modules/x/docker-compose.yml', paths)

    def test_should_keep_a_finding_when_its_line_moves(self) -> None:
        moved = KICS.replace('"line": 4', '"line": 9')

        self.assertEqual(KicsReport(TREE, WORKDIR).findings(KICS)[0].fingerprint, KicsReport(TREE, WORKDIR).findings(moved)[0].fingerprint)
