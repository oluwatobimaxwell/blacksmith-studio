"""The Security page's API."""

from __future__ import annotations

from unittest.mock import patch

from rest_framework.test import APITestCase

from apps.organizations.__tests__.factories import make_user
from apps.sprints.models import SprintStatus, Task, TaskDomain
from apps.sprints.services.__tests__._factories import seed_project, seed_sprint, seed_user

from apps.security.enums import ScanTrigger
from apps.security.models import SecurityFinding, SecurityScan
from apps.security.services import FindingMerge, FixTicketText, GitleaksReport, OsvReport
from apps.security.__tests__._fixtures import LEAKS, OSV, TREE


class SecurityViewTests(APITestCase):
    def setUp(self) -> None:
        self.owner = seed_user()
        self.project = seed_project(self.owner)
        self.project.repo_full_name = 'acme/app'
        self.project.save(update_fields=['repo_full_name'])
        self.client.force_authenticate(self.owner)
        self.url = f'/api/projects/{self.project.pk}/security/'

    def test_should_count_open_findings_by_severity(self) -> None:
        scan = SecurityScan.objects.create(project=self.project, trigger=ScanTrigger.NIGHTLY, status='done')
        FindingMerge().apply(scan, OsvReport(TREE).findings(OSV) + GitleaksReport(TREE).findings(LEAKS), tools={'gitleaks'})

        overview = self.client.get(self.url).json()

        self.assertEqual(overview['open_by_severity'], {'critical': 1, 'high': 1, 'medium': 1, 'low': 0})
        self.assertEqual(overview['latest_scan']['id'], str(scan.pk))
        self.assertEqual(overview['by_status'], {'open': 3, 'muted': 0, 'fixed': 0})

    def test_should_list_findings_worst_first(self) -> None:
        scan = SecurityScan.objects.create(project=self.project, trigger=ScanTrigger.NIGHTLY)
        FindingMerge().apply(scan, OsvReport(TREE).findings(OSV) + GitleaksReport(TREE).findings(LEAKS), tools=set())

        listed = self.client.get(f'{self.url}findings/').json()

        self.assertEqual([each['severity'] for each in listed], ['critical', 'high', 'medium'])

    def test_should_start_a_scan_when_asked(self) -> None:
        with patch('apps.security.tasks.run_security_scan.apply_async'):
            answer = self.client.post(f'{self.url}scans/')

        self.assertEqual((answer.status_code, answer.json()['trigger']), (202, 'manual'))

    def test_should_let_only_a_manager_change_the_settings(self) -> None:
        self.client.force_authenticate(make_user('stranger@example.com'))

        self.assertIn(self.client.patch(f'{self.url}settings/', {'schedule': 'off'}, format='json').status_code, (403, 404))

    def test_should_list_the_finished_scans_newest_first_for_the_trend(self) -> None:
        SecurityScan.objects.create(project=self.project, trigger=ScanTrigger.NIGHTLY, status='done', counts={'open': 4})
        SecurityScan.objects.create(project=self.project, trigger=ScanTrigger.PUSH, status='running')

        listed = self.client.get(f'{self.url}scans/').json()

        self.assertEqual([scan['counts']['open'] for scan in listed], [4])


class TriageViewTests(APITestCase):
    def setUp(self) -> None:
        self.owner = seed_user()
        self.project = seed_project(self.owner)
        self.client.force_authenticate(self.owner)
        self.url = f'/api/projects/{self.project.pk}/security/'
        scan = SecurityScan.objects.create(project=self.project, trigger=ScanTrigger.NIGHTLY)
        FindingMerge().apply(scan, OsvReport(TREE).findings(OSV) + GitleaksReport(TREE).findings(LEAKS), tools=set())
        self.secret = SecurityFinding.objects.get(project=self.project, kind='secret')

    def test_should_mute_a_finding_and_open_it_again(self) -> None:
        muted = self.client.post(
            f'{self.url}findings/mute/', {'finding_ids': [str(self.secret.pk)], 'muted': True, 'note': ' A test key. '}, format='json',
        )
        self.secret.refresh_from_db()
        self.assertEqual((muted.status_code, self.secret.status, self.secret.muted_note), (204, 'muted', 'A test key.'))

        self.client.post(f'{self.url}findings/mute/', {'finding_ids': [str(self.secret.pk)], 'muted': False}, format='json')
        self.secret.refresh_from_db()
        self.assertEqual((self.secret.status, self.secret.muted_note), ('open', ''))

    def test_should_write_one_fix_ticket_into_the_sprint_picked_and_link_it(self) -> None:
        sprint = seed_sprint(self.project, number=1, code='PAY', status=SprintStatus.ACTIVE)

        answer = self.client.post(
            f'{self.url}fix-tickets/', {'finding_ids': [str(self.secret.pk)], 'sprint_id': str(sprint.pk)}, format='json',
        )

        self.assertEqual(answer.status_code, 201)
        self.assertTrue(answer.json()['code'].startswith('PAY-'))
        self.assertIn('Revoke the secret committed in', answer.json()['title'])
        self.assertEqual(Task.objects.get(code=answer.json()['code']).domain, TaskDomain.SECURITY)
        listed = self.client.get(f'{self.url}findings/').json()
        self.assertEqual([each['fix_ticket']['code'] for each in listed if each['id'] == str(self.secret.pk)], [answer.json()['code']])
        again = self.client.post(f'{self.url}fix-tickets/', {'finding_ids': [str(self.secret.pk)]}, format='json')
        self.assertEqual(again.status_code, 400)

    def test_should_put_a_fix_ticket_in_the_backlog_when_no_sprint_is_picked(self) -> None:
        answer = self.client.post(f'{self.url}fix-tickets/', {'finding_ids': [str(self.secret.pk)]}, format='json')

        self.assertEqual(answer.status_code, 201, answer.content)
        self.assertTrue(Task.objects.get(code=answer.json()['code']).sprint.is_backlog)

    def test_should_refuse_a_sprint_that_is_over_or_elsewhere(self) -> None:
        over = seed_sprint(self.project, number=2, code='OLD', status=SprintStatus.COMPLETED)

        refused = self.client.post(
            f'{self.url}fix-tickets/', {'finding_ids': [str(self.secret.pk)], 'sprint_id': str(over.pk)}, format='json',
        )
        elsewhere = self.client.post(
            f'{self.url}fix-tickets/', {'finding_ids': [str(self.secret.pk)], 'sprint_id': '00000000-0000-0000-0000-000000000000'}, format='json',
        )

        self.assertEqual((refused.status_code, elsewhere.status_code), (400, 400))
        self.assertIn('backlog', str(refused.json()))


class FixTicketTextTests(APITestCase):
    def test_should_upgrade_to_the_release_that_clears_every_advisory_in_release_order(self) -> None:
        def advisory(fixed_in: list[str]) -> SecurityFinding:
            return SecurityFinding(kind='dependency', severity='high', title='Pollution', location={
                'path': 'package-lock.json', 'package': 'tinypool', 'version': '1.9.0', 'fixed_in': fixed_in,
            })

        text = FixTicketText([advisory(['1.9.2', '2.0.0']), advisory(['1.10.0'])])

        self.assertEqual(text.title, 'Upgrade tinypool in package-lock.json')
        self.assertTrue(text.description.startswith('Upgrade tinypool from 1.9.0 to 1.10.0 or later.'))

