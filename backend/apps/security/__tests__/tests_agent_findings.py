"""The security teammate reading the project's findings through its tools, from a chat in the Security center."""

from __future__ import annotations

from unittest.mock import patch

from django.urls import reverse
from rest_framework.test import APITestCase

from apps.previews.__tests__._factories import seed_starter_project
from apps.sandboxes.enums import SandboxState
from apps.sandboxes.models import Sandbox
from apps.sandboxes.services.git_gate import GitGrants
from apps.sprints.models import Task
from apps.sprints.services.chats.project_session_service import ProjectSessionService
from apps.sprints.utils.enums import ProjectSessionKind

from apps.security.models import SecurityFinding


class AgentFindingsTests(APITestCase):
    def setUp(self) -> None:
        self.project = seed_starter_project()
        session = ProjectSessionService.current(self.project, self.project.user, ProjectSessionKind.SECURITY)
        sandbox = Sandbox.objects.create(project=self.project, session=session, state=SandboxState.READY)
        self.token = GitGrants().open(sandbox=sandbox, branch='security/x').agent_tools_url.rstrip('/').split('/')[-2]
        self.package = self.finding('a', kind='dependency', severity='medium', title='Prototype pollution in tinypool', location={
            'path': 'package-lock.json', 'package': 'tinypool', 'version': '1.9.0', 'fixed_in': ['1.9.2'],
        })
        self.secret = self.finding('b', kind='secret', severity='critical', title='AWS credentials', location={
            'path': 'settings.py', 'line': 2,
        })
        self.finding('c', kind='config', severity='high', title='Privileged container', status='muted', location={'path': 'compose.yml'})

    def finding(self, fingerprint: str, **fields) -> SecurityFinding:
        return SecurityFinding.objects.create(project=self.project, fingerprint=fingerprint, tool='osv', rule='RULE-1', **fields)

    def ask(self, name: str, **data) -> tuple[int, str]:
        answer = self.client.post(reverse('session-tool', kwargs={'token': self.token, 'name': name}), data, format='json')
        return answer.status_code, answer.content.decode()

    def test_should_list_the_open_findings_worst_first_with_where_each_is(self) -> None:
        status, text = self.ask('security_findings')

        self.assertEqual(status, 200)
        self.assertLess(text.index('AWS credentials'), text.index('Prototype pollution'))
        self.assertIn(f'{self.secret.pk} · Critical · Secret in the code · AWS credentials · settings.py:2', text)
        self.assertNotIn('Privileged container', text)

    def test_should_list_another_status_when_asked_and_refuse_one_that_is_not(self) -> None:
        muted = self.ask('security_findings', status='muted')
        unknown = self.ask('security_findings', status='gone')

        self.assertIn('Privileged container', muted[1])
        self.assertEqual(unknown[0], 400)

    def test_should_read_one_finding_with_the_change_that_fixes_it(self) -> None:
        status, text = self.ask('read_security_finding', finding_id=str(self.package.pk))

        self.assertEqual(status, 200)
        self.assertIn('Upgrade tinypool from 1.9.0 to 1.9.2 or later.', text)
        self.assertIn('- package: tinypool', text)

    def test_should_not_read_a_finding_of_another_project_or_a_malformed_id(self) -> None:
        other = SecurityFinding.objects.create(
            project=seed_starter_project(email='other@example.com'), fingerprint='z', kind='secret', tool='gitleaks', rule='x', severity='low', title='Elsewhere',
        )

        self.assertEqual(self.ask('read_security_finding', finding_id=str(other.pk))[0], 404)
        self.assertEqual(self.ask('read_security_finding', finding_id='nope')[0], 404)

    def test_should_mute_open_findings_with_the_reason_kept_and_tell_the_page(self) -> None:
        with patch('apps.security.services.security_events.SecurityEvents.findings_changed') as told:
            status, text = self.ask('mute_security_findings', finding_ids=[str(self.secret.pk)], note='A test key with no access.')

        self.secret.refresh_from_db()
        self.assertEqual((status, self.secret.status, self.secret.muted_note), (200, 'muted', 'A test key with no access.'))
        self.assertIn('Muted 1 finding', text)
        told.assert_called_once_with(self.project.pk)

    def test_should_not_mute_without_a_reason_or_a_finding_that_is_open(self) -> None:
        no_reason = self.ask('mute_security_findings', finding_ids=[str(self.secret.pk)], note=' ')
        muted_already = self.ask('mute_security_findings', finding_ids=[str(SecurityFinding.objects.get(fingerprint='c').pk)], note='Fine.')

        self.assertEqual((no_reason[0], muted_already[0]), (400, 409))

    def test_should_write_a_fix_ticket_into_the_backlog_once(self) -> None:
        with self.captureOnCommitCallbacks(execute=True):
            status, text = self.ask('write_fix_ticket', finding_ids=[str(self.package.pk)])
        again = self.ask('write_fix_ticket', finding_ids=[str(self.package.pk)])

        self.package.refresh_from_db()
        self.assertEqual(status, 200, text)
        self.assertTrue(Task.objects.get(pk=self.package.fix_task_id).sprint.is_backlog)
        self.assertIn(self.package.fix_task.code, text)
        self.assertEqual(again[0], 409)

    def test_should_refuse_muting_and_tickets_to_someone_who_may_not(self) -> None:
        with patch('utils.capabilities.Capabilities.allows', return_value=False):
            muting = self.ask('mute_security_findings', finding_ids=[str(self.secret.pk)], note='Fine.')
            ticket = self.ask('write_fix_ticket', finding_ids=[str(self.package.pk)])
            reading = self.ask('security_findings')

        self.assertEqual((muting[0], ticket[0], reading[0]), (403, 403, 200))

