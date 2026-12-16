"""End-to-end tests for the task endpoints."""

from __future__ import annotations

from datetime import date

from rest_framework.test import APIClient, APITestCase

from apps.ai.__tests__._stand_in_team import StandInTeam
from apps.projects.models import (
    Archetype, Project, ProjectMode, SetupPath, Specialization,
)
from apps.users.models import CustomUser

from apps.sprints.models import (
    Sprint,
    SprintEvent,
    SprintEventAction,
    SprintStatus,
    Task,
    TaskDomain,
    TaskStatus,
)


def _seed():
    user = CustomUser.objects.create_user(
        email='owner@example.com', password='x', first_name='O',
    )
    project = Project.objects.create(
        user=user, name='P', archetype=Archetype.STARTUP_SENIOR,
        specialization=Specialization.FULLSTACK, setup_path=SetupPath.NEW,
    )
    sprint = Sprint.objects.create(
        project=project, number=1, code='TST', name='S',
        status=SprintStatus.ACTIVE,
        start_date=date(2026, 5, 1), end_date=date(2026, 5, 15),
    )
    return user, project, sprint


class TaskCreateTests(APITestCase):
    def setUp(self) -> None:
        self.user, _, self.sprint = _seed()
        self.client: APIClient
        self.client.force_authenticate(user=self.user)

    def test_nested_sprint_create_route_should_be_gone(self) -> None:
        # Task creation is agent-only — the nested
        # `/api/sprints/<id>/tasks/` route is removed alongside the
        # rest of the sprint mutation surface.
        r = self.client.post(
            f'/api/sprints/{self.sprint.id}/tasks/',
            {'title': 'Ship onboarding tweak', 'priority': 'high'},
            format='json',
        )
        self.assertIn(r.status_code, (404, 405))

    def test_top_level_post_should_be_unavailable(self) -> None:
        # Task creation is agent-only.
        r = self.client.post(
            '/api/tasks/', {'title': 'X', 'sprint_id': str(self.sprint.id)},
            format='json',
        )
        self.assertIn(r.status_code, (404, 405))


class TaskTransitionTests(APITestCase):
    def setUp(self) -> None:
        self.user, _, self.sprint = _seed()
        self.client.force_authenticate(user=self.user)
        self.task = Task.objects.create(
            sprint=self.sprint, title='T', status=TaskStatus.TODO,
        )

    def test_should_transition_status(self) -> None:
        r = self.client.post(
            f'/api/tasks/{self.task.id}/transition/',
            {'status': 'in_progress'}, format='json',
        )
        self.assertEqual(r.status_code, 200, r.content)
        self.assertEqual(r.data['status'], 'in_progress')

    def test_should_400_on_non_active_sprint(self) -> None:
        self.sprint.status = SprintStatus.COMPLETED
        self.sprint.save(update_fields=['status'])
        r = self.client.post(
            f'/api/tasks/{self.task.id}/transition/',
            {'status': 'done'}, format='json',
        )
        self.assertEqual(r.status_code, 400)


class TaskReReviewEndpointTests(APITestCase):
    def setUp(self) -> None:
        from unittest.mock import patch

        self.user, self.project, self.sprint = _seed()
        self.project.repo_full_name = 'octo/repo'
        self.project.github_installation_id = 42
        self.project.save(
            update_fields=['repo_full_name', 'github_installation_id'],
        )
        self.client.force_authenticate(user=self.user)
        self.task = Task.objects.create(
            sprint=self.sprint, title='T', status=TaskStatus.IN_REVIEW,
            github_branch='TXN-001-x', github_pr_number=11,
            github_pr_url='https://github.com/octo/repo/pull/11',
        )

        gate = patch(
            'apps.github.services.code_review.gates.in_review.InReviewGate.check',
        )
        self.mock_gate = gate.start()
        self.addCleanup(gate.stop)

        run = patch(
            'apps.github.services.code_review.dispatch.ReviewDispatch.review',
        )
        self.mock_run = run.start()
        self.addCleanup(run.stop)

    def _post(self):
        with self.captureOnCommitCallbacks(execute=True):
            return self.client.post(
                f'/api/tasks/{self.task.id}/re-review/',
            )

    def test_should_return_202_and_dispatch_when_gate_passes(self) -> None:
        r = self._post()
        self.assertEqual(r.status_code, 202)
        self.mock_run.assert_called_once()
        (dispatched, *_), kwargs = self.mock_run.call_args
        self.assertEqual(dispatched.github_pr_number, 11)
        self.assertTrue(kwargs['on_commit'])

    def test_should_400_when_gate_refuses(self) -> None:
        from apps.github.services.code_review import InReviewGateError

        self.mock_gate.side_effect = InReviewGateError('PR is closed')
        r = self._post()
        self.assertEqual(r.status_code, 400)
        self.assertIn('PR is closed', r.data['detail'])
        self.mock_run.assert_not_called()


class TaskReviewsEndpointTests(APITestCase):
    """`GET /api/tasks/{id}/reviews` — every pass on this task's PR.

    The rounds have been recorded since reviews existed and had no way
    to reach a reader: the task carried `latest_review_result`, so
    somebody could see *that* changes were requested and never *which*.
    """

    def setUp(self) -> None:
        self.user, self.project, self.sprint = _seed()
        self.project.repo_full_name = 'octo/repo'
        self.project.save(update_fields=['repo_full_name'])
        self.client.force_authenticate(user=self.user)
        self.task = Task.objects.create(
            sprint=self.sprint, title='T', status=TaskStatus.IN_REVIEW,
            github_branch='TXN-001-x', github_pr_number=11,
        )

    def _get(self):
        return self.client.get(f'/api/tasks/{self.task.id}/reviews/')

    def _round(self, **over):
        from apps.github.models import PullRequest, ReviewResult, ReviewRound
        from django.utils import timezone

        pull_request, _ = PullRequest.objects.get_or_create(
            project=self.project, pr_number=11,
            defaults={'head_branch': 'TXN-001-x'},
        )
        return ReviewRound.objects.create(**{
            'pull_request': pull_request,
            'commit_sha': 'a' * 40,
            'result': ReviewResult.CHANGES_REQUESTED,
            'summary_text': 'The retry path can double-charge.',
            'findings': [{
                'file': 'billing/charge.py',
                'line': 42,
                'severity': 'high',
                'summary': 'Retrying a charge can bill twice.',
                'failure_scenario': 'Timeout on the first attempt.',
                'things_to_learn': 'Idempotency keys.',
            }],
            'findings_total': 1,
            'findings_by_severity': {'high': 1},
            'posted_at': timezone.now(),
            **over,
        })

    def test_should_carry_the_reviewer_words_and_the_findings(self) -> None:
        self._round()

        r = self._get()

        self.assertEqual(r.status_code, 200)
        self.assertEqual(len(r.data), 1)
        self.assertEqual(
            r.data[0]['summary_text'], 'The retry path can double-charge.',
        )
        finding = r.data[0]['findings'][0]
        self.assertEqual(finding['file'], 'billing/charge.py')
        self.assertEqual(finding['line'], 42)
        self.assertEqual(finding['things_to_learn'], 'Idempotency keys.')

    def test_should_put_the_newest_round_first(self) -> None:
        """A re-review answers the round before it, so the reader wants
        the latest answer at the top."""
        from django.utils import timezone

        older = self._round(commit_sha='b' * 40)
        type(older).objects.filter(pk=older.pk).update(
            posted_at=timezone.now() - timezone.timedelta(hours=3),
        )
        newest = self._round(commit_sha='c' * 40)

        r = self._get()

        self.assertEqual(
            [entry['id'] for entry in r.data],
            [str(newest.id), str(older.id)],
        )

    def test_should_answer_empty_for_a_task_with_no_pull_request(
        self,
    ) -> None:
        """A ticket closing on a written note was never reviewed. The
        tab renders that as its own state — a 404 would read as a
        broken page."""
        Task.objects.filter(pk=self.task.pk).update(github_pr_number=None)

        r = self._get()

        self.assertEqual(r.status_code, 200)
        self.assertEqual(r.data, [])

    def test_should_hide_another_users_task(self) -> None:
        other = CustomUser.objects.create_user(
            email='other@example.com', password='x',
        )
        self.client.force_authenticate(user=other)

        self.assertEqual(self._get().status_code, 404)


class TaskGithubBranchUrlTests(APITestCase):
    def setUp(self) -> None:
        self.user, self.project, self.sprint = _seed()
        self.client.force_authenticate(user=self.user)
        self.task = Task.objects.create(
            sprint=self.sprint, title='T', status=TaskStatus.TODO,
        )

    def _fetch(self) -> dict:
        r = self.client.get(f'/api/tasks/{self.task.id}/')
        self.assertEqual(r.status_code, 200, r.content)
        return r.data

    def test_is_null_when_branch_is_empty(self) -> None:
        self.project.repo_full_name = 'octo/repo'
        self.project.save(update_fields=['repo_full_name'])
        self.assertIsNone(self._fetch()['github_branch_url'])

    def test_is_null_when_project_has_no_repo(self) -> None:
        self.task.github_branch = 'feat/HSEC-004-x'
        self.task.save(update_fields=['github_branch'])
        self.assertIsNone(self._fetch()['github_branch_url'])

    def test_builds_github_tree_url_when_both_present(self) -> None:
        self.project.repo_full_name = 'octo/repo'
        self.project.save(update_fields=['repo_full_name'])
        self.task.github_branch = 'feat/HSEC-004-x'
        self.task.save(update_fields=['github_branch'])
        self.assertEqual(
            self._fetch()['github_branch_url'],
            'https://github.com/octo/repo/tree/feat/HSEC-004-x',
        )

    def test_preserves_slashes_but_escapes_spaces(self) -> None:
        self.project.repo_full_name = 'octo/repo'
        self.project.save(update_fields=['repo_full_name'])
        self.task.github_branch = 'feat/has space'
        self.task.save(update_fields=['github_branch'])
        self.assertEqual(
            self._fetch()['github_branch_url'],
            'https://github.com/octo/repo/tree/feat/has%20space',
        )


class TaskLinkGithubTests(APITestCase):
    def setUp(self) -> None:
        self.user, _, self.sprint = _seed()
        self.client.force_authenticate(user=self.user)
        self.task = Task.objects.create(
            sprint=self.sprint, title='T', status=TaskStatus.TODO,
        )

    def test_should_link_branch_and_pr(self) -> None:
        r = self.client.post(
            f'/api/tasks/{self.task.id}/link-github/',
            {
                'github_branch': 'feature/login',
                'github_pr_url': 'https://github.com/blacksmith/blacksmith/pull/42',
            },
            format='json',
        )
        self.assertEqual(r.status_code, 200, r.content)
        self.assertEqual(r.data['github_branch'], 'feature/login')
        self.assertEqual(
            r.data['github_pr_url'],
            'https://github.com/blacksmith/blacksmith/pull/42',
        )

    def test_should_clear_link(self) -> None:
        self.task.github_branch = 'feature/login'
        self.task.github_pr_url = 'https://github.com/x/y/pull/1'
        self.task.save(update_fields=['github_branch', 'github_pr_url'])
        r = self.client.post(
            f'/api/tasks/{self.task.id}/link-github/',
            {'clear': True}, format='json',
        )
        self.assertEqual(r.status_code, 200, r.content)
        self.assertEqual(r.data['github_branch'], '')
        self.assertEqual(r.data['github_pr_url'], '')

    def test_should_reject_invalid_pr_url(self) -> None:
        r = self.client.post(
            f'/api/tasks/{self.task.id}/link-github/',
            {'github_pr_url': 'not-a-url'}, format='json',
        )
        self.assertEqual(r.status_code, 400)


class TaskCreateBranchTests(APITestCase):
    def setUp(self) -> None:
        self.user, self.project, self.sprint = _seed()
        self.client.force_authenticate(user=self.user)
        self.task = Task.objects.create(
            sprint=self.sprint, code='HSEC-004',
            title='Student sign-up endpoint',
            status=TaskStatus.TODO,
        )
        self.project.repo_full_name = 'octo/repo'
        self.project.github_installation_id = 42
        self.project.save(
            update_fields=['repo_full_name', 'github_installation_id'],
        )

    def _post(self, body):
        return self.client.post(
            f'/api/tasks/{self.task.id}/create-branch/',
            body, format='json',
        )

    def _patch_service(self, mock_create_or_link):
        # Patch the service class the view instantiates per-request so
        # tests don't touch GithubClient or the network.
        from unittest.mock import patch
        return patch(
            'apps.sprints.views.task.TaskBranchService',
            return_value=type(
                '_StubService', (), {
                    'create_or_link_branch': mock_create_or_link,
                },
            )(),
        )

    def test_should_persist_branch_and_return_envelope(self) -> None:
        from unittest.mock import MagicMock
        from apps.github.services.task_branch_service import CreateBranchResult

        def fake_create(*, actor, task, branch_name, from_branch=None):
            task.github_branch = branch_name
            task.save(update_fields=['github_branch'])
            return CreateBranchResult(
                task=task, was_existing=False, source_branch='main',
            )

        stub = MagicMock(side_effect=fake_create)
        with self._patch_service(stub):
            r = self._post({'branch': 'feat/HSEC-004-x'})
        self.assertEqual(r.status_code, 200, r.content)
        self.assertEqual(r.data['task']['github_branch'], 'feat/HSEC-004-x')
        self.assertFalse(r.data['was_existing'])
        self.assertEqual(r.data['source_branch'], 'main')
        stub.assert_called_once()

    def test_should_surface_was_existing_softsuccess(self) -> None:
        from unittest.mock import MagicMock
        from apps.github.services.task_branch_service import CreateBranchResult

        def fake_create(*, actor, task, branch_name, from_branch=None):
            task.github_branch = branch_name
            task.save(update_fields=['github_branch'])
            return CreateBranchResult(
                task=task, was_existing=True, source_branch='',
            )

        with self._patch_service(MagicMock(side_effect=fake_create)):
            r = self._post({'branch': 'feat/HSEC-004-x'})
        self.assertEqual(r.status_code, 200, r.content)
        self.assertTrue(r.data['was_existing'])

    def test_should_400_no_github_when_project_not_connected(self) -> None:
        from unittest.mock import MagicMock
        from apps.github.services.task_branch_service import GithubNotConfigured

        stub = MagicMock(side_effect=GithubNotConfigured('not connected'))
        with self._patch_service(stub):
            r = self._post({'branch': 'feat/HSEC-004-x'})
        self.assertEqual(r.status_code, 400)
        self.assertEqual(r.data['code'], 'no_github')

    def test_should_404_when_repo_not_found(self) -> None:
        from unittest.mock import MagicMock
        from clients.github import GithubNotFoundError

        stub = MagicMock(side_effect=GithubNotFoundError('Not Found', 404))
        with self._patch_service(stub):
            r = self._post({'branch': 'feat/HSEC-004-x'})
        self.assertEqual(r.status_code, 404)
        self.assertEqual(r.data['code'], 'not_found')

    def test_should_403_when_forbidden(self) -> None:
        from unittest.mock import MagicMock
        from clients.github import GithubForbiddenError

        stub = MagicMock(
            side_effect=GithubForbiddenError('forbidden', 403),
        )
        with self._patch_service(stub):
            r = self._post({'branch': 'feat/HSEC-004-x'})
        self.assertEqual(r.status_code, 403)
        self.assertEqual(r.data['code'], 'forbidden')

    def test_should_400_on_github_validation_error(self) -> None:
        from unittest.mock import MagicMock
        from clients.github import GithubValidationError

        stub = MagicMock(
            side_effect=GithubValidationError('Invalid ref', 422),
        )
        with self._patch_service(stub):
            r = self._post({'branch': 'feat/HSEC-004-x'})
        self.assertEqual(r.status_code, 400)
        self.assertEqual(r.data['code'], 'github_validation')

    def test_should_502_when_github_misbehaves(self) -> None:
        from unittest.mock import MagicMock
        from clients.github import GithubClientError

        stub = MagicMock(
            side_effect=GithubClientError('rate limited', 429),
        )
        with self._patch_service(stub):
            r = self._post({'branch': 'feat/HSEC-004-x'})
        self.assertEqual(r.status_code, 502)
        self.assertEqual(r.data['code'], 'github_error')

    def test_should_thread_from_branch_to_service(self) -> None:
        from unittest.mock import MagicMock
        from apps.github.services.task_branch_service import CreateBranchResult

        captured = {}

        def fake_create(*, actor, task, branch_name, from_branch=None):
            captured['from_branch'] = from_branch
            task.github_branch = branch_name
            task.save(update_fields=['github_branch'])
            return CreateBranchResult(
                task=task, was_existing=False,
                source_branch=from_branch or 'main',
            )

        with self._patch_service(MagicMock(side_effect=fake_create)):
            r = self._post(
                {'branch': 'feat/HSEC-004-x', 'from_branch': 'develop'},
            )
        self.assertEqual(r.status_code, 200, r.content)
        self.assertEqual(captured['from_branch'], 'develop')
        self.assertEqual(r.data['source_branch'], 'develop')

    def test_should_400_repo_empty_when_repo_has_no_commits(self) -> None:
        from unittest.mock import MagicMock
        from clients.github import GithubEmptyRepoError

        stub = MagicMock(
            side_effect=GithubEmptyRepoError('no commits yet', 404),
        )
        with self._patch_service(stub):
            r = self._post({'branch': 'feat/HSEC-004-x'})
        self.assertEqual(r.status_code, 400)
        self.assertEqual(r.data['code'], 'repo_empty')

    def test_should_reject_branch_with_invalid_chars(self) -> None:
        r = self._post({'branch': 'feat/has spaces'})
        self.assertEqual(r.status_code, 400)

    def test_should_reject_branch_with_leading_slash(self) -> None:
        r = self._post({'branch': '/feat/x'})
        self.assertEqual(r.status_code, 400)

    def test_should_reject_branch_with_trailing_slash(self) -> None:
        r = self._post({'branch': 'feat/x/'})
        self.assertEqual(r.status_code, 400)

    def test_should_reject_branch_with_double_dot(self) -> None:
        r = self._post({'branch': 'feat/x..y'})
        self.assertEqual(r.status_code, 400)

    def test_should_reject_missing_branch(self) -> None:
        r = self._post({})
        self.assertEqual(r.status_code, 400)


class TaskMutationsLockedDownTests(APITestCase):
    """Task creation and full update stay agent-only; verify those
    routes are not exposed. Assignment (see `TaskAssignEndpointTests`)
    and deletion (see `TaskDeleteEndpointTests`) are user-driven."""

    def setUp(self) -> None:
        self.user, _, self.sprint = _seed()
        self.client.force_authenticate(user=self.user)
        self.task = Task.objects.create(sprint=self.sprint, title='T')

    def _gone(self, status_code: int) -> None:
        self.assertIn(status_code, (404, 405))

    def test_partial_update_should_be_unavailable(self) -> None:
        r = self.client.patch(
            f'/api/tasks/{self.task.id}/', {'title': 'Y'}, format='json',
        )
        self._gone(r.status_code)


class TaskListTests(APITestCase):
    def setUp(self) -> None:
        self.user, _, self.sprint = _seed()
        self.client.force_authenticate(user=self.user)

    def test_should_only_see_own_tasks(self) -> None:
        Task.objects.create(sprint=self.sprint, title='Mine')

        other = CustomUser.objects.create_user(
            email='other@example.com', password='x', first_name='O',
        )
        other_project = Project.objects.create(
            user=other, name='X', archetype=Archetype.STARTUP_SENIOR,
            specialization=Specialization.FULLSTACK, setup_path=SetupPath.NEW,
        )
        other_sprint = Sprint.objects.create(
            project=other_project, number=1, name='S', status=SprintStatus.ACTIVE,
            start_date=date(2026, 5, 1), end_date=date(2026, 5, 15),
        )
        Task.objects.create(sprint=other_sprint, title='Theirs')

        r = self.client.get('/api/tasks/')
        titles = [t['title'] for t in r.data['results']]
        self.assertEqual(titles, ['Mine'])


class TaskCreatePrTests(APITestCase):
    def setUp(self) -> None:
        self.user, self.project, self.sprint = _seed()
        self.client.force_authenticate(user=self.user)
        self.task = Task.objects.create(
            sprint=self.sprint, code='HSEC-004', title='Sign-up endpoint',
            status=TaskStatus.TODO, github_branch='feat/HSEC-004-x',
        )
        self.project.repo_full_name = 'octo/repo'
        self.project.github_installation_id = 42
        self.project.save(
            update_fields=['repo_full_name', 'github_installation_id'],
        )

    def _post(self, body):
        return self.client.post(
            f'/api/tasks/{self.task.id}/create-pr/', body, format='json',
        )

    def _patch_service(self, mock_create):
        from unittest.mock import patch
        return patch(
            'apps.sprints.views.task.TaskPrService',
            return_value=type(
                '_StubService', (), {'create_pr': mock_create},
            )(),
        )

    def test_should_persist_pr_url_and_number_and_return_envelope(self) -> None:
        from unittest.mock import MagicMock
        from apps.github.services.task_pr_service import CreatePrResult
        from clients.github import GithubPullRequest

        pull = GithubPullRequest(
            number=42,
            url='https://github.com/octo/repo/pull/42',
            title='Add feature', state='open',
            merged=False, draft=False,
            head_ref='feat/HSEC-004-x', head_sha='c' * 40, base_ref='main',
            merged_at=None, closed_at=None, updated_at=None,
        )

        def fake_create(*, actor, task, title, body='', base=None, draft=False):
            task.github_pr_url = pull.url
            task.github_pr_number = pull.number
            task.save(update_fields=['github_pr_url', 'github_pr_number'])
            return CreatePrResult(task=task, pull_request=pull)

        stub = MagicMock(side_effect=fake_create)
        with self._patch_service(stub):
            r = self._post({'title': 'Add feature'})

        self.assertEqual(r.status_code, 200, r.content)
        self.assertEqual(r.data['task']['github_pr_number'], 42)
        self.assertEqual(r.data['pull_request']['state'], 'open')
        self.assertFalse(r.data['pull_request']['merged'])
        stub.assert_called_once()

    def test_should_400_no_github_when_project_not_connected(self) -> None:
        from unittest.mock import MagicMock
        from apps.github.services.task_pr_service import GithubNotConfigured

        stub = MagicMock(side_effect=GithubNotConfigured('not connected'))
        with self._patch_service(stub):
            r = self._post({'title': 'Add feature'})
        self.assertEqual(r.status_code, 400)
        self.assertEqual(r.data['code'], 'no_github')

    def test_should_422_on_github_validation(self) -> None:
        from unittest.mock import MagicMock
        from clients.github import GithubValidationError

        stub = MagicMock(side_effect=GithubValidationError(
            'A pull request already exists for feat/HSEC-004-x.', 422,
        ))
        with self._patch_service(stub):
            r = self._post({'title': 'Add feature'})
        self.assertEqual(r.status_code, 422)
        self.assertEqual(r.data['code'], 'github_validation')

    def test_should_403_when_forbidden(self) -> None:
        from unittest.mock import MagicMock
        from clients.github import GithubForbiddenError

        stub = MagicMock(side_effect=GithubForbiddenError('forbidden', 403))
        with self._patch_service(stub):
            r = self._post({'title': 'Add feature'})
        self.assertEqual(r.status_code, 403)

    def test_should_400_when_title_missing(self) -> None:
        r = self._post({})
        self.assertEqual(r.status_code, 400)


class TaskPrDetailsTests(APITestCase):
    def setUp(self) -> None:
        self.user, self.project, self.sprint = _seed()
        self.client.force_authenticate(user=self.user)
        self.task = Task.objects.create(
            sprint=self.sprint, code='HSEC-004', title='Sign-up endpoint',
            status=TaskStatus.TODO,
            github_pr_number=42,
            github_pr_url='https://github.com/octo/repo/pull/42',
        )
        self.project.repo_full_name = 'octo/repo'
        self.project.github_installation_id = 42
        self.project.save(
            update_fields=['repo_full_name', 'github_installation_id'],
        )

    def _get(self):
        return self.client.get(f'/api/tasks/{self.task.id}/pr/')

    def _patch_service(self, mock_get_pr):
        from unittest.mock import patch
        return patch(
            'apps.sprints.views.task.TaskPrService',
            return_value=type(
                '_StubService', (), {'get_pr': mock_get_pr},
            )(),
        )

    def test_should_return_live_pull_request_from_service(self) -> None:
        from unittest.mock import MagicMock
        from clients.github import GithubPullRequest

        pull = GithubPullRequest(
            number=42,
            url='https://github.com/octo/repo/pull/42',
            title='Add feature', state='closed',
            merged=True, draft=False,
            head_ref='feat/HSEC-004-x', head_sha='c' * 40, base_ref='main',
            merged_at='2026-06-04T10:00:00Z',
            closed_at='2026-06-04T10:00:00Z',
            updated_at='2026-06-04T10:00:00Z',
        )
        stub = MagicMock(return_value=pull)
        with self._patch_service(stub):
            r = self._get()
        self.assertEqual(r.status_code, 200, r.content)
        self.assertEqual(r.data['state'], 'closed')
        self.assertTrue(r.data['merged'])
        self.assertEqual(r.data['number'], 42)

    def test_should_404_when_task_has_no_pr(self) -> None:
        from unittest.mock import MagicMock

        stub = MagicMock(return_value=None)
        with self._patch_service(stub):
            r = self._get()
        self.assertEqual(r.status_code, 404)
        self.assertEqual(r.data['code'], 'not_linked')

    def test_should_404_when_pr_missing_on_github(self) -> None:
        from unittest.mock import MagicMock
        from clients.github import GithubNotFoundError

        stub = MagicMock(side_effect=GithubNotFoundError('Not Found', 404))
        with self._patch_service(stub):
            r = self._get()
        self.assertEqual(r.status_code, 404)
        self.assertEqual(r.data['code'], 'not_found')

    def test_should_400_no_github_when_project_not_connected(self) -> None:
        from unittest.mock import MagicMock
        from apps.github.services.task_pr_service import GithubNotConfigured

        stub = MagicMock(side_effect=GithubNotConfigured('not connected'))
        with self._patch_service(stub):
            r = self._get()
        self.assertEqual(r.status_code, 400)
        self.assertEqual(r.data['code'], 'no_github')


class TaskSerializerPullRequestStatusTests(APITestCase):
    def setUp(self) -> None:
        self.user, self.project, self.sprint = _seed()
        self.client.force_authenticate(user=self.user)
        self.task = Task.objects.create(
            sprint=self.sprint, code='TST-001', title='T',
            status=TaskStatus.DONE,
        )

    def _get(self) -> dict:
        r = self.client.get(f'/api/tasks/{self.task.id}/')
        self.assertEqual(r.status_code, 200, r.content)
        return r.data

    def _make_pr(self, *, status: str, pr_number: int = 7, task=None):
        from apps.github.models import PullRequest

        return PullRequest.objects.create(
            project=self.project, task=task,
            pr_number=pr_number,
            repo_full_name='octo/repo', head_branch='feat/x',
            status=status,
        )

    def test_should_be_null_when_no_pr_is_linked(self) -> None:
        self.assertIsNone(self._get()['pull_request_status'])

    def test_should_resolve_via_task_fk(self) -> None:
        self._make_pr(status='merged', task=self.task)
        self.assertEqual(self._get()['pull_request_status'], 'merged')

    def test_should_resolve_via_github_pr_number_when_fk_missing(
        self,
    ) -> None:
        self._make_pr(status='open', pr_number=42, task=None)
        self.task.github_pr_number = 42
        self.task.save(update_fields=['github_pr_number'])
        self.assertEqual(self._get()['pull_request_status'], 'open')

    def test_should_return_draft_when_pr_is_draft(self) -> None:
        self._make_pr(status='draft', task=self.task)
        self.assertEqual(self._get()['pull_request_status'], 'draft')

    def test_should_prefer_most_recently_opened_pr(self) -> None:
        from django.utils import timezone

        older = self._make_pr(
            status='closed', pr_number=1, task=self.task,
        )
        older.opened_at = timezone.now() - timezone.timedelta(days=3)
        older.save(update_fields=['opened_at'])
        self._make_pr(status='merged', pr_number=2, task=self.task)
        self.assertEqual(self._get()['pull_request_status'], 'merged')


class TaskAssignEndpointTests(APITestCase):
    def setUp(self) -> None:
        from apps.organizations.enums import EnrollmentStatus
        from apps.organizations.models import Enrollment
        from apps.projects.models import ProjectMembership

        self.owner, self.project, self.sprint = _seed()
        # Add a second, active human member on the project so the
        # picker has someone real to hand work to.
        self.member = CustomUser.objects.create_user(
            email='member@example.com', password='x', first_name='Bola',
        )
        Enrollment.objects.create(
            organization=self.project.organization, user=self.member,
            status=EnrollmentStatus.ACTIVE,
        )
        ProjectMembership.objects.create(
            project=self.project, user=self.member,
        )
        # A third user who's only enrolled in the org (or nowhere) —
        # not a project member. Used to prove the endpoint refuses
        # off-roster assignments.
        self.stranger = CustomUser.objects.create_user(
            email='stranger@example.com', password='x', first_name='X',
        )
        self.task = Task.objects.create(
            sprint=self.sprint, title='Wire billing', code='TST-7',
            status=TaskStatus.TODO,
        )
        self.client.force_authenticate(user=self.owner)

    def _url(self) -> str:
        return f'/api/tasks/{self.task.id}/assign/'

    def test_should_assign_task_to_project_member(self) -> None:
        r = self.client.post(
            self._url(), {'user_id': self.member.pk}, format='json',
        )
        self.assertEqual(r.status_code, 200, r.content)
        self.assertEqual(r.data['assignee_user'], self.member.pk)
        self.task.refresh_from_db()
        self.assertEqual(self.task.assignee_user_id, self.member.pk)

    def test_should_unassign_when_user_id_is_null(self) -> None:
        # Seed as already-assigned so the unassign is a real transition.
        self.task.assignee_user = self.member
        self.task.save(update_fields=['assignee_user'])
        r = self.client.post(
            self._url(), {'user_id': None}, format='json',
        )
        self.assertEqual(r.status_code, 200, r.content)
        self.task.refresh_from_db()
        self.assertIsNone(self.task.assignee_user_id)

    def test_should_unassign_when_body_is_empty(self) -> None:
        # Omitted `user_id` behaves the same as `null` — the FE picker's
        # "Unassigned" option sends an empty body.
        self.task.assignee_user = self.member
        self.task.save(update_fields=['assignee_user'])
        r = self.client.post(self._url(), {}, format='json')
        self.assertEqual(r.status_code, 200, r.content)
        self.task.refresh_from_db()
        self.assertIsNone(self.task.assignee_user_id)

    def test_should_400_when_user_is_not_a_project_member(self) -> None:
        r = self.client.post(
            self._url(), {'user_id': self.stranger.pk}, format='json',
        )
        self.assertEqual(r.status_code, 400)
        # Message points at the offending field.
        self.assertIn('user_id', r.data)

    def test_should_400_when_target_membership_was_removed(self) -> None:
        # Someone who used to be on the project but has been removed
        # must NOT sneak back in via a stale FE cache picking their id.
        from django.utils import timezone
        from apps.projects.models import ProjectMembership

        removed_membership = ProjectMembership.objects.get(
            project=self.project, user=self.member,
        )
        removed_membership.removed_at = timezone.now()
        removed_membership.save(update_fields=['removed_at'])
        r = self.client.post(
            self._url(), {'user_id': self.member.pk}, format='json',
        )
        self.assertEqual(r.status_code, 400)
        self.assertIn('user_id', r.data)

    def test_should_404_when_caller_is_not_a_project_member(self) -> None:
        # The queryset filters by active membership — a stranger with
        # a valid session but no seat can't even see the row, let alone
        # reassign it.
        self.client.force_authenticate(user=self.stranger)
        r = self.client.post(
            self._url(), {'user_id': self.member.pk}, format='json',
        )
        self.assertEqual(r.status_code, 404)

    def test_should_400_when_sprint_is_archived(self) -> None:
        # The service raises `TaskMutationError` which the view
        # translates to a 400.
        self.sprint.status = SprintStatus.ARCHIVED
        self.sprint.save(update_fields=['status'])
        r = self.client.post(
            self._url(), {'user_id': self.member.pk}, format='json',
        )
        self.assertEqual(r.status_code, 400)

    def test_should_notify_new_assignee_on_success(self) -> None:
        from apps.notifications.enums import NotificationEvent
        from apps.notifications.models import NotificationReceipt

        r = self.client.post(
            self._url(), {'user_id': self.member.pk}, format='json',
        )
        self.assertEqual(r.status_code, 200, r.content)
        self.assertTrue(
            NotificationReceipt.objects.filter(
                user=self.member,
                event_kind=NotificationEvent.TASK_ASSIGNED.value,
            ).exists(),
        )


class TaskDeleteEndpointTests(APITestCase):
    """`DELETE /api/tasks/{id}/` — the destructive counterpart to
    cancelling. Unguarded by status on purpose."""

    def setUp(self) -> None:
        self.user, _, self.sprint = _seed()
        self.client.force_authenticate(user=self.user)

    def _task(self, status: str = TaskStatus.TODO) -> Task:
        return Task.objects.create(
            sprint=self.sprint, title='T', status=status,
        )

    def test_should_delete_a_todo_task(self) -> None:
        task = self._task()
        r = self.client.delete(f'/api/tasks/{task.id}/')
        self.assertEqual(r.status_code, 204, r.content)
        self.assertFalse(Task.objects.filter(pk=task.pk).exists())

    def test_should_not_delete_across_projects(self) -> None:
        other = CustomUser.objects.create_user(
            email='other@example.com', password='x', first_name='X',
        )
        self.client.force_authenticate(user=other)
        task = self._task()
        r = self.client.delete(f'/api/tasks/{task.id}/')
        self.assertEqual(r.status_code, 404)
        self.assertTrue(Task.objects.filter(pk=task.pk).exists())


class TaskCancelTests(APITestCase):
    """Cancelling is a status, not an endpoint — it rides `transition`
    and is undone the same way."""

    def setUp(self) -> None:
        self.user, _, self.sprint = _seed()
        self.client.force_authenticate(user=self.user)
        self.task = Task.objects.create(
            sprint=self.sprint, title='T', status=TaskStatus.IN_PROGRESS,
        )

    def _transition(self, status: str):
        return self.client.post(
            f'/api/tasks/{self.task.id}/transition/',
            {'status': status}, format='json',
        )

    def test_should_cancel_a_task_in_flight(self) -> None:
        r = self._transition(TaskStatus.CANCELLED)
        self.assertEqual(r.status_code, 200, r.content)
        self.task.refresh_from_db()
        self.assertEqual(self.task.status, TaskStatus.CANCELLED)

    def test_should_be_reversible(self) -> None:
        self._transition(TaskStatus.CANCELLED)
        r = self._transition(TaskStatus.TODO)
        self.assertEqual(r.status_code, 200, r.content)
        self.task.refresh_from_db()
        self.assertEqual(self.task.status, TaskStatus.TODO)

    def test_should_cancel_even_on_a_sprint_that_is_not_active(self) -> None:
        # Setting work down is cleanup — it can't require the sprint to
        # be running, or a planned sprint's tasks are stuck forever.
        self.sprint.status = SprintStatus.PLANNED
        self.sprint.save(update_fields=['status'])
        r = self._transition(TaskStatus.CANCELLED)
        self.assertEqual(r.status_code, 200, r.content)


class TaskBoardVisibilityTests(APITestCase):
    """Drafts and cancelled work stay off the board, but remain
    readable when asked for by name."""

    def setUp(self) -> None:
        self.user, _, self.sprint = _seed()
        self.client.force_authenticate(user=self.user)
        Task.objects.create(
            sprint=self.sprint, title='Real', status=TaskStatus.TODO,
        )
        self.draft = Task.objects.create(
            sprint=self.sprint, title='Draft', status=TaskStatus.DRAFT,
        )
        Task.objects.create(
            sprint=self.sprint, title='Dropped', status=TaskStatus.CANCELLED,
        )

    def _titles(self, query: str = '') -> set[str]:
        r = self.client.get(f'/api/tasks/{query}')
        self.assertEqual(r.status_code, 200, r.content)
        rows = r.json()
        rows = rows['results'] if isinstance(rows, dict) else rows
        return {row['title'] for row in rows}

    def test_should_hide_drafts_and_cancelled_by_default(self) -> None:
        self.assertEqual(self._titles(), {'Real'})

    def test_should_return_drafts_when_asked_for(self) -> None:
        self.assertEqual(self._titles('?status=draft'), {'Draft'})

    def test_should_return_cancelled_when_asked_for(self) -> None:
        self.assertEqual(self._titles('?status=cancelled'), {'Dropped'})

    def test_should_keep_blocked_on_the_board(self) -> None:
        """Blocked has no lane of its own — it renders inside In
        progress — and stuck work is the work most worth seeing."""
        Task.objects.create(
            sprint=self.sprint, title='Stuck', status=TaskStatus.BLOCKED,
        )
        self.assertEqual(self._titles(), {'Real', 'Stuck'})


class TaskSetAsideTests(APITestCase):
    """`?set_aside=true` — the drawer's query, and the exact
    complement of the board: everything the board does not show."""

    def setUp(self) -> None:
        self.user, _, self.sprint = _seed()
        self.client.force_authenticate(user=self.user)
        Task.objects.create(
            sprint=self.sprint, title='Live', status=TaskStatus.TODO,
        )
        Task.objects.create(
            sprint=self.sprint, title='Dropped', status=TaskStatus.CANCELLED,
        )
        Task.objects.create(
            sprint=self.sprint, title='Proposed', status=TaskStatus.DRAFT,
        )
        Task.objects.create(
            sprint=self.sprint, title='Rejected', status=TaskStatus.CANCELLED,
        )
        Task.objects.create(
            sprint=self.sprint, title='Stuck', status=TaskStatus.BLOCKED,
        )

    def _titles(self, query: str) -> set[str]:
        r = self.client.get(f'/api/tasks/{query}')
        self.assertEqual(r.status_code, 200, r.content)
        rows = r.json()
        rows = rows['results'] if isinstance(rows, dict) else rows
        return {row['title'] for row in rows}

    def test_should_return_everything_off_the_board(self) -> None:
        """Drafts included. A draft used to match neither this query
        nor the board's, so it existed on no surface at all."""
        self.assertEqual(
            self._titles('?set_aside=true'),
            {'Dropped', 'Rejected', 'Proposed'},
        )

    def test_should_leave_board_work_out(self) -> None:
        titles = self._titles('?set_aside=true')
        self.assertNotIn('Live', titles)
        self.assertNotIn('Stuck', titles)

    def test_should_be_inert_when_false(self) -> None:
        # Falls through to the normal board rules.
        self.assertEqual(self._titles('?set_aside=false'), {'Live', 'Stuck'})

    def test_should_partition_every_task_between_the_two(self) -> None:
        """The property that was broken: board and drawer together
        account for every task, with no overlap."""
        board = self._titles('')
        aside = self._titles('?set_aside=true')
        self.assertEqual(board & aside, set())
        self.assertEqual(
            board | aside,
            {t.title for t in Task.objects.filter(sprint=self.sprint)},
        )


class TaskRestoreTests(APITestCase):
    """`POST /tasks/{id}/restore/` — the drawer's one button.

    Restoring has to work from every way a task left the board, and on
    a sprint that is no longer active: tidying up a finished sprint is
    exactly when someone reaches for it.
    """

    def setUp(self) -> None:
        self.user, _, self.sprint = _seed()
        self.client.force_authenticate(user=self.user)

    def _restore(self, task: Task):
        return self.client.post(f'/api/tasks/{task.id}/restore/')

    def _task(self, status: str) -> Task:
        return Task.objects.create(
            sprint=self.sprint, title='T', status=status,
        )

    def test_should_bring_a_cancelled_task_back_to_todo(self) -> None:
        task = self._task(TaskStatus.CANCELLED)
        r = self._restore(task)
        self.assertEqual(r.status_code, 200, r.content)
        task.refresh_from_db()
        self.assertEqual(task.status, TaskStatus.TODO)

    def test_should_bring_a_draft_onto_the_board(self) -> None:
        """A draft that never got promoted was reachable from no
        screen at all. It is in the drawer now, and this is the way
        out of it."""
        task = self._task(TaskStatus.DRAFT)
        self._restore(task)
        task.refresh_from_db()
        self.assertEqual(task.status, TaskStatus.TODO)

    def test_should_leave_a_board_task_alone(self) -> None:
        """No-op rather than a reset, so a double-click can't walk an
        in-review task back to the top of the board."""
        task = self._task(TaskStatus.IN_REVIEW)
        self._restore(task)
        task.refresh_from_db()
        self.assertEqual(task.status, TaskStatus.IN_REVIEW)

    def test_should_work_on_a_sprint_that_is_not_active(self) -> None:
        self.sprint.status = SprintStatus.COMPLETED
        self.sprint.save(update_fields=['status'])
        task = self._task(TaskStatus.CANCELLED)
        r = self._restore(task)
        self.assertEqual(r.status_code, 200, r.content)
        task.refresh_from_db()
        self.assertEqual(task.status, TaskStatus.TODO)

    def test_should_move_the_task_from_the_drawer_to_the_board(self) -> None:
        task = self._task(TaskStatus.CANCELLED)
        self._restore(task)
        aside = self.client.get('/api/tasks/?set_aside=true').json()
        aside = aside['results'] if isinstance(aside, dict) else aside
        board = self.client.get('/api/tasks/').json()
        board = board['results'] if isinstance(board, dict) else board
        self.assertNotIn(str(task.id), {row['id'] for row in aside})
        self.assertIn(str(task.id), {row['id'] for row in board})

    def test_should_record_a_restored_event(self) -> None:
        task = self._task(TaskStatus.CANCELLED)
        self._restore(task)
        self.assertTrue(
            SprintEvent.objects.filter(
                task=task, action=SprintEventAction.TASK_RESTORED,
            ).exists(),
        )


class TaskActivityTests(APITestCase):
    """`paginate_queryset` is overridden viewset-wide to attach pull
    requests, which only makes sense for pages of tasks. `activity`
    paginates `SprintEvent`s, and attaching PR data to those went
    looking for `github_pr_number` on a row that has never had one —
    a 500 on every task page that showed its activity feed."""

    def setUp(self) -> None:
        self.user, _, self.sprint = _seed()
        self.client.force_authenticate(user=self.user)
        self.task = Task.objects.create(
            sprint=self.sprint, title='T', status=TaskStatus.TODO,
        )
        # The page has to hold at least one row: the failure is inside
        # the loop over it, so an empty feed passes either way and
        # proves nothing.
        SprintEvent.objects.create(
            sprint=self.sprint,
            task=self.task,
            action=SprintEventAction.TASK_STATUS_CHANGED,
        )

    def test_should_return_activity_without_touching_pull_requests(self) -> None:
        response = self.client.get(f'/api/tasks/{self.task.id}/activity/')

        self.assertEqual(response.status_code, 200)
        self.assertTrue(response.json()['results'])

    def test_should_still_attach_pull_requests_to_a_task_page(self) -> None:
        # The guard must not disable the thing the override exists for.
        response = self.client.get('/api/tasks/', {'sprint': str(self.sprint.id)})

        self.assertEqual(response.status_code, 200)
        self.assertTrue(response.json()['results'])


class TaskPrFilesTests(APITestCase):
    """The diff behind the walkthrough's evidence pane.

    Read live rather than from anything stored: the conversation asks
    about the change as it stands, and a cached diff would have the
    apprentice defending code they have since rewritten.
    """

    def setUp(self) -> None:
        self.user, self.project, self.sprint = _seed()
        self.client.force_authenticate(user=self.user)

    def _task(self, **kw) -> Task:
        return Task.objects.create(sprint=self.sprint, title='T', **kw)

    def test_should_return_an_empty_list_for_a_ticket_with_no_pr(self) -> None:
        # A ticket that closes on a written note has no diff. That is a
        # shape the pane renders, not an error it recovers from — a 404
        # here would put an error state on an ordinary ticket.
        task = self._task()

        response = self.client.get(f'/api/tasks/{task.pk}/pr/files/')

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data, [])


class TaskTeammateTests(StandInTeam, APITestCase):
    """`POST /tasks/<id>/teammate/` — the agent doing the work.

    Its own endpoint because it answers a different question from
    `assign`, and carries a rule `assign` does not: only a
    professional project has a teammate to put on anything.
    """

    def setUp(self) -> None:
        self.user, self.project, self.sprint = _seed()
        self.project.mode = ProjectMode.PROFESSIONAL
        self.project.ai_teammates_enabled = True
        self.project.save(update_fields=['mode', 'ai_teammates_enabled'])
        self.task = Task.objects.create(
            sprint=self.sprint, title='Add the login form', code='TST-9',
            status=TaskStatus.TODO, domain=TaskDomain.FRONTEND,
            assignee_user=self.user,
        )
        self.client: APIClient
        self.client.force_authenticate(user=self.user)

    def _url(self) -> str:
        return f'/api/tasks/{self.task.id}/teammate/'

    def test_should_put_a_named_teammate_on_the_task(self) -> None:
        r = self.client.post(self._url(), {'agent_slug': 'tunde'}, format='json')

        self.assertEqual(r.status_code, 200)
        self.assertEqual(r.data['assignee_agent_slug'], 'tunde')
        self.assertEqual(r.data['teammate']['kind'], 'agent')

    def test_should_leave_the_owner_alone(self) -> None:
        r = self.client.post(self._url(), {'agent_slug': 'tunde'}, format='json')

        self.assertEqual(r.data['assignee_user'], self.user.pk)
        # `assignee` keeps naming the person even with a slug beside
        # it, or the board card would repoint to the agent.
        self.assertEqual(r.data['assignee']['kind'], 'user')

    def test_should_pick_by_domain_on_an_empty_body(self) -> None:
        r = self.client.post(self._url(), {}, format='json')

        self.assertEqual(r.status_code, 200)
        self.assertEqual(r.data['assignee_agent_slug'], 'ravi')

    def test_should_take_the_teammate_off_on_a_blank_slug(self) -> None:
        self.task.assignee_agent_slug = 'tunde'
        self.task.save(update_fields=['assignee_agent_slug'])

        r = self.client.post(self._url(), {'agent_slug': ''}, format='json')

        self.assertEqual(r.status_code, 200)
        self.assertEqual(r.data['assignee_agent_slug'], '')
        self.assertIsNone(r.data['teammate'])
        self.assertEqual(r.data['assignee_user'], self.user.pk)

    def test_should_refuse_on_an_apprenticeship_project(self) -> None:
        self.project.mode = ProjectMode.APPRENTICESHIP
        self.project.save(update_fields=['mode'])

        r = self.client.post(self._url(), {'agent_slug': 'tunde'}, format='json')

        self.assertEqual(r.status_code, 400)

    def test_should_refuse_while_teammates_are_switched_off(self) -> None:
        self.project.ai_teammates_enabled = False
        self.project.save(update_fields=['ai_teammates_enabled'])

        r = self.client.post(self._url(), {'agent_slug': 'tunde'}, format='json')

        self.assertEqual(r.status_code, 400)

    def test_should_refuse_a_slug_that_names_nobody(self) -> None:
        r = self.client.post(self._url(), {'agent_slug': 'nobody'}, format='json')

        self.assertEqual(r.status_code, 400)
