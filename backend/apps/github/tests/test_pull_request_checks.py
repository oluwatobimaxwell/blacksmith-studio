"""A pull request's state and CI checks: read from GitHub, kept, sent to
its ticket, and read again whenever a push or a check moves."""

from __future__ import annotations

from unittest import mock

from django.test import TestCase
from rest_framework.test import APITestCase

from apps.github.models import PullRequest
from apps.github.models.pull_request import PullRequestStatus
from apps.github.services.pull_request_checks import PullRequestChecks
from apps.github.services.webhook_dispatch import WebhookDispatcher
from clients.github import GithubCheck, GithubForbiddenError, GithubPullRequest

from apps.github.tests._factories import make_project, make_sprint, make_task

SHA = 'a' * 40
REFRESH = 'apps.github.tasks.refresh_pull_request_checks.delay'


def _remote(*, mergeable_state: str = 'clean', merged: bool = False, state: str = 'open') -> GithubPullRequest:
    return GithubPullRequest(
        number=11, url='https://github.com/octo/repo/pull/11', title='add button', state=state, merged=merged,
        draft=False, head_ref='TXN-001', head_sha=SHA, base_ref='main', merged_at=None, closed_at=None,
        updated_at=None, mergeable_state=mergeable_state,
    )


def _check(name: str, status: str = 'completed', conclusion: str = 'success') -> GithubCheck:
    return GithubCheck(
        name=name, status=status, conclusion=conclusion, url=f'https://github.com/octo/repo/runs/{name}',
        started_at='2026-09-25T10:00:00Z', completed_at='2026-09-25T10:02:00Z' if status == 'completed' else None,
    )


def _pr() -> PullRequest:
    project = make_project(repo_full_name='octo/repo', github_installation_id=4242)
    task = make_task(make_sprint(project))
    return PullRequest.objects.create(
        project=project, task=task, pr_number=11, repo_full_name='octo/repo', head_branch='TXN-001',
    )


class PullRequestChecksTests(TestCase):
    def setUp(self) -> None:
        self.pr = _pr()
        self.client_double = mock.Mock()
        self.client_double.get_pull_request.return_value = _remote()
        self.client_double.list_checks.return_value = [
            _check('tests'), _check('lint', conclusion='failure'), _check('build', status='in_progress', conclusion=''),
            _check('docs', conclusion='skipped'),
        ]
        self.checks = PullRequestChecks(client_for=lambda installation_id: self.client_double)

    def _refresh(self) -> bool:
        with mock.patch('apps.realtime_v2.RealtimeBus') as bus:
            unknown = self.checks.refresh(self.pr)
        self.bus = bus
        return unknown

    def test_should_keep_each_check_as_it_reads_on_the_ticket(self) -> None:
        self._refresh()

        self.pr.refresh_from_db()
        self.assertEqual(
            [(check['name'], check['result']) for check in self.pr.checks],
            [('tests', 'passed'), ('lint', 'failed'), ('build', 'running'), ('docs', 'skipped')],
        )
        self.assertEqual((self.pr.head_sha, self.pr.mergeable_state), (SHA, 'clean'))
        self.assertIsNotNone(self.pr.checked_at)
        self.client_double.list_checks.assert_called_once_with('octo/repo', SHA)

    def test_should_send_the_state_to_the_ticket(self) -> None:
        self._refresh()

        _, action = self.bus.task_live.publish.call_args.args
        sent = self.bus.task_live.publish.call_args.kwargs
        self.assertEqual((action, sent['task_id'], sent['pull_request']['pr_number']), ('pull_request', str(self.pr.task_id), 11))

    def test_should_ask_again_while_github_works_out_whether_it_can_merge(self) -> None:
        self.client_double.get_pull_request.return_value = _remote(mergeable_state='unknown')

        self.assertTrue(self._refresh())

    def test_should_see_a_merge_made_on_github(self) -> None:
        self.client_double.get_pull_request.return_value = _remote(state='closed', merged=True)

        self._refresh()

        self.pr.refresh_from_db()
        self.assertEqual(self.pr.status, PullRequestStatus.MERGED)

    def test_should_keep_the_state_and_say_the_checks_cannot_be_read_without_permission(self) -> None:
        self.client_double.list_checks.side_effect = GithubForbiddenError('Resource not accessible by integration')

        self._refresh()

        self.pr.refresh_from_db()
        self.assertEqual((self.pr.mergeable_state, self.pr.checks), ('clean', None))

    def test_should_leave_a_project_without_the_app_alone(self) -> None:
        self.pr.project.github_installation_id = None
        self.pr.project.save(update_fields=['github_installation_id'])

        self.assertFalse(self._refresh())
        self.client_double.get_pull_request.assert_not_called()


class CheckWebhookTests(TestCase):
    def setUp(self) -> None:
        self.pr = _pr()

    def _deliver(self, event: str, payload: dict) -> mock.Mock:
        with mock.patch(REFRESH) as refresh, self.captureOnCommitCallbacks(execute=True):
            WebhookDispatcher().handle(event, {'repository': {'full_name': 'octo/repo'}, **payload})
        return refresh

    def test_should_read_again_when_a_check_run_moves(self) -> None:
        refresh = self._deliver('check_run', {
            'action': 'completed',
            'check_run': {'head_sha': SHA, 'pull_requests': [{'number': 11}], 'check_suite': {'head_branch': 'TXN-001'}},
        })

        refresh.assert_called_once_with(str(self.pr.pk))

    def test_should_read_again_for_a_status_on_the_branch(self) -> None:
        refresh = self._deliver('status', {'sha': 'b' * 40, 'branches': [{'name': 'TXN-001'}]})

        refresh.assert_called_once_with(str(self.pr.pk))

    def test_should_leave_a_closed_pull_request_alone(self) -> None:
        PullRequest.objects.filter(pk=self.pr.pk).update(status=PullRequestStatus.MERGED)

        refresh = self._deliver('check_suite', {'check_suite': {'head_sha': SHA, 'head_branch': 'TXN-001', 'pull_requests': []}})

        refresh.assert_not_called()


class CiFailureBriefTests(TestCase):
    def setUp(self) -> None:
        from clients.github import GithubAnnotation, GithubCheckReport, GithubJobFailure

        self.pr = _pr()
        PullRequest.objects.filter(pk=self.pr.pk).update(checks=[
            {'name': 'frontend / tests', 'result': 'failed', 'url': 'https://gh/runs/7', 'id': 7, 'app': 'github-actions'},
            {'name': 'deploy', 'result': 'failed', 'url': 'https://ci.example/9', 'id': 0, 'app': ''},
            {'name': 'lint', 'result': 'passed', 'url': '', 'id': 8, 'app': 'github-actions'},
        ])
        self.pr.refresh_from_db()
        self.client_double = mock.Mock()
        self.client_double.check_report.return_value = GithubCheckReport(
            title='2 tests failed', summary='',
            annotations=[GithubAnnotation(path='src/intake.tsx', line=42, level='failure', message="Expected 'Save'")],
        )
        self.client_double.job_failure.return_value = GithubJobFailure(step='Run tests', log_tail='FAIL src/intake.spec.tsx')

    def _write(self) -> str:
        from apps.github.services.ci_failure_brief import CiFailureBrief

        return CiFailureBrief(client_for=lambda installation_id: self.client_double).write(self.pr)

    def test_should_tell_the_developer_what_each_failed_check_reported(self) -> None:
        brief = self._write()

        self.assertIn('## frontend / tests', brief)
        self.assertIn("- src/intake.tsx:42 (failure): Expected 'Save'", brief)
        self.assertIn('Failed at the step "Run tests"', brief)
        self.assertIn('FAIL src/intake.spec.tsx', brief)
        self.assertNotIn('## lint', brief)

    def test_should_still_name_a_check_it_cannot_read(self) -> None:
        brief = self._write()

        self.assertIn('## deploy\nLog: https://ci.example/9', brief)

    def test_should_name_the_check_when_github_refuses_its_details(self) -> None:
        from clients.github import GithubForbiddenError

        self.client_double.check_report.side_effect = GithubForbiddenError('no')
        self.client_double.job_failure.side_effect = GithubForbiddenError('no')

        self.assertIn('## frontend / tests\nLog: https://gh/runs/7', self._write())


class CiReportTests(TestCase):
    def setUp(self) -> None:
        from apps.github.services.ci_report import CiReport

        self.pr = _pr()
        self.brief = mock.Mock()
        self.brief.write.return_value = 'The brief.'
        self.report = CiReport(checks=mock.Mock(), brief=self.brief)

    def _describe(self, checks) -> str:
        self.pr.checks = checks
        return self.report.describe(self.pr)

    def test_should_hand_over_the_brief_when_a_check_failed(self) -> None:
        self.assertEqual(self._describe([{'name': 'tests', 'result': 'failed'}]), 'The brief.')

    def test_should_say_which_are_still_running_and_not_to_wait(self) -> None:
        text = self._describe([{'name': 'e2e', 'result': 'running'}, {'name': 'lint', 'result': 'passed'}])

        self.assertIn('Still running: e2e', text)
        self.assertIn('Do not wait', text)

    def test_should_say_when_everything_passed(self) -> None:
        self.assertEqual(self._describe([{'name': 'lint', 'result': 'passed'}]), 'All 1 CI checks passed.')

    def test_should_say_plainly_when_the_checks_cannot_be_read(self) -> None:
        self.assertIn("can't be read", self._describe(None))

    def test_should_read_github_again_before_answering(self) -> None:
        checks = mock.Mock()
        from apps.github.services.ci_report import CiReport

        CiReport(checks=checks, brief=self.brief).for_task(self.pr.task)

        checks.refresh.assert_called_once()


class PrStatusEndpointTests(APITestCase):
    def test_should_give_the_ticket_its_pull_request_as_last_read(self) -> None:
        pr = _pr()
        PullRequest.objects.filter(pk=pr.pk).update(
            mergeable_state='clean', checks=[{'name': 'tests', 'result': 'passed', 'url': '', 'started_at': None, 'completed_at': None}],
            checked_at='2026-09-25T10:00:00Z',
        )
        self.client.force_authenticate(pr.project.user)

        response = self.client.get(f'/api/tasks/{pr.task_id}/pr/status/')

        self.assertEqual(response.status_code, 200, response.data)
        self.assertEqual(response.data['pull_request']['checks'][0]['result'], 'passed')

    def test_should_read_a_pull_request_never_read_before(self) -> None:
        pr = _pr()
        self.client.force_authenticate(pr.project.user)

        with mock.patch(REFRESH) as refresh:
            self.client.get(f'/api/tasks/{pr.task_id}/pr/status/')

        refresh.assert_called_once_with(str(pr.pk))

    def test_should_read_github_again_when_asked(self) -> None:
        pr = _pr()
        self.client.force_authenticate(pr.project.user)

        with mock.patch('apps.github.services.pull_request_checks.PullRequestChecks.refresh', return_value=False) as refresh:
            response = self.client.post(f'/api/tasks/{pr.task_id}/pr/status/refresh/')

        self.assertEqual(response.status_code, 200, response.data)
        refresh.assert_called_once()
        self.assertEqual(response.data['pull_request']['pr_number'], 11)

    def test_should_say_plainly_when_github_does_not_answer(self) -> None:
        from clients.github import GithubClientError

        pr = _pr()
        self.client.force_authenticate(pr.project.user)

        with mock.patch('apps.github.services.pull_request_checks.PullRequestChecks.refresh', side_effect=GithubClientError('boom')):
            response = self.client.post(f'/api/tasks/{pr.task_id}/pr/status/refresh/')

        self.assertEqual((response.status_code, response.data['detail']), (502, "GitHub didn't answer. Try again in a moment."))

    def test_should_have_nothing_to_read_without_a_pull_request(self) -> None:
        project = make_project(repo_full_name='octo/repo', github_installation_id=4242)
        task = make_task(make_sprint(project))
        self.client.force_authenticate(project.user)

        self.assertEqual(self.client.post(f'/api/tasks/{task.pk}/pr/status/refresh/').status_code, 404)


class MergeEndpointTests(APITestCase):
    def setUp(self) -> None:
        from apps.sprints.models import Task, TaskStatus

        self.pr = _pr()
        # Done: the ticket is closed, its checks passed and GitHub can merge it, so it may merge.
        Task.objects.filter(pk=self.pr.task_id).update(status=TaskStatus.DONE)
        PullRequest.objects.filter(pk=self.pr.pk).update(
            status=PullRequestStatus.OPEN, mergeable_state='clean', head_sha=SHA,
            checks=[{'name': 'tests', 'result': 'passed', 'url': '', 'started_at': None, 'completed_at': None}],
        )
        self.client.force_authenticate(self.pr.project.user)
        # Read before deciding; never GitHub itself here.
        self.refresh = mock.patch.object(PullRequestChecks, 'refresh').start()
        self.addCleanup(mock.patch.stopall)

    def _post(self):
        return self.client.post(f'/api/tasks/{self.pr.task_id}/pr/merge/')

    def test_should_refuse_a_pull_request_whose_checks_failed_though_github_would_merge_it(self) -> None:
        PullRequest.objects.filter(pk=self.pr.pk).update(mergeable_state='unstable', checks=[{'name': 'tests', 'result': 'failed'}])

        with mock.patch('apps.github.services.task_pr_service.TaskPrService.merge_pr') as merge:
            response = self._post()

        self.assertEqual(response.status_code, 400)
        self.assertIn("1 CI check didn't pass", response.data['detail'])
        merge.assert_not_called()

    def test_should_squash_it_into_its_base_as_the_owner_and_read_it_back(self) -> None:
        with mock.patch('apps.github.services.task_pr_service.TaskPrService.merge_pr') as merge:
            response = self._post()

        self.assertEqual(response.status_code, 200, response.data)
        self.assertEqual(merge.call_args.kwargs['merge_method'], 'squash')
        self.assertEqual(merge.call_args.kwargs['actor'].user, self.pr.project.user)
        self.assertEqual((merge.call_args.kwargs['number'], merge.call_args.kwargs['sha']), (11, SHA))
        self.refresh.assert_called_once()
        self.assertEqual(response.data['pull_request']['status'], 'merged')

    def test_should_refuse_and_keep_the_ticket_open_when_github_cannot_be_read(self) -> None:
        from apps.sprints.models import Task, TaskStatus
        from clients.github import GithubClientError

        Task.objects.filter(pk=self.pr.task_id).update(status=TaskStatus.IN_REVIEW)
        self.refresh.side_effect = GithubClientError('timeout')
        with mock.patch('apps.github.services.task_pr_service.TaskPrService.merge_pr') as merge:
            response = self._post()

        self.assertEqual(response.status_code, 400)
        self.assertIn("GitHub didn't answer", response.data['detail'])
        merge.assert_not_called()

    def test_should_not_merge_when_the_branch_moved_after_it_was_read(self) -> None:
        from clients.github import GithubValidationError

        with mock.patch(
            'apps.github.services.task_pr_service.TaskPrService.merge_pr',
            side_effect=GithubValidationError('Head branch was modified', 409),
        ):
            response = self._post()

        self.assertEqual(response.status_code, 400)
        self.assertIn('changed while it was merging', response.data['detail'])
        self.pr.refresh_from_db()
        self.assertEqual(self.pr.status, PullRequestStatus.OPEN)

    def test_should_say_what_github_said_when_it_will_not(self) -> None:
        from clients.github import GithubValidationError

        with mock.patch(
            'apps.github.services.task_pr_service.TaskPrService.merge_pr',
            side_effect=GithubValidationError('Pull Request is not mergeable', 405),
        ):
            response = self._post()

        self.assertEqual(response.status_code, 400)
        self.assertEqual(response.data['detail'], 'GitHub would not merge it: Pull Request is not mergeable')

    def test_should_ask_for_the_owners_github_rather_than_merge_as_the_bot(self) -> None:
        from apps.github.services.task_pr_service import NoOAuthGrantError

        with mock.patch(
            'apps.github.services.task_pr_service.TaskPrService.merge_pr',
            side_effect=NoOAuthGrantError('Reconnect your GitHub account so this action is attributed to you.'),
        ):
            response = self._post()

        self.assertEqual(response.status_code, 400)
        self.assertIn('Reconnect your GitHub account', response.data['detail'])


class _TeammateTicketTestCase(APITestCase):
    """A pull request on a ticket the teammate can be asked to work."""

    def setUp(self) -> None:
        from apps.projects.models import ProjectMode

        self.pr = _pr()
        project = self.pr.project
        project.mode, project.ai_teammates_enabled = ProjectMode.PROFESSIONAL, True
        project.save(update_fields=['mode', 'ai_teammates_enabled'])
        task = self.pr.task
        task.assignee_agent_slug = 'tunde'
        task.assignee_user = project.user
        task.save(update_fields=['assignee_agent_slug', 'assignee_user'])
        self.client.force_authenticate(project.user)

    def _post(self, what: str):
        with mock.patch('apps.sprints.services.runs.task_run_service.TaskRunService.dispatch'):
            return self.client.post(f'/api/tasks/{self.pr.task_id}/pr/{what}/')


class FixConflictsEndpointTests(_TeammateTicketTestCase):
    def test_should_ask_the_teammate_to_bring_the_branch_up_to_date(self) -> None:
        from apps.sprints.services.task_work.conflict_fix import ConflictFix

        PullRequest.objects.filter(pk=self.pr.pk).update(mergeable_state='dirty')

        response = self._post('fix-conflicts')

        self.assertEqual((response.status_code, response.data['body']), (201, ConflictFix.NOTE))

    def test_should_refuse_a_pull_request_with_no_conflicts(self) -> None:
        PullRequest.objects.filter(pk=self.pr.pk).update(mergeable_state='clean')

        response = self._post('fix-conflicts')

        self.assertEqual((response.status_code, response.data['detail']), (400, 'This pull request has no conflicts to fix.'))


class OwnQaCheckTests(TestCase):
    """Our own "Blacksmith QA" check is the checklist, shown as its own step, never read back as CI."""

    def test_should_leave_the_qa_check_out_of_the_ci_checks(self) -> None:
        from unittest.mock import MagicMock

        from apps.github.services.pull_request_checks import PullRequestChecks
        from clients.github import GithubCheck

        client = MagicMock()
        client.list_checks.return_value = [
            GithubCheck(
                name='Blacksmith QA', status='in_progress', conclusion='', url='', started_at=None, completed_at=None,
            ),
            GithubCheck(
                name='lint', status='completed', conclusion='success', url='', started_at=None, completed_at=None,
            ),
        ]

        self.assertEqual([check.name for check in PullRequestChecks._checks(client, 'acme/atlas', 'c' * 40)], ['lint'])
