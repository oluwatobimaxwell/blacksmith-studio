"""A project's sandboxes, listed for a chat waiting for a machine, and freed by those who may."""

from __future__ import annotations

from unittest import mock

from rest_framework.test import APITestCase

from apps.ai.agent_slugs import AgentSlug
from apps.previews.__tests__._factories import seed_starter_project
from apps.projects.models import Project, ProjectMembership
from apps.sandboxes.enums import OperationKind, SandboxState
from apps.sandboxes.models import Sandbox, SandboxOperation
from apps.sprints.models import ProjectSession, TaskRun, TaskRunState
from apps.sprints.services.sandboxes.sandbox_freeing import BUSY
from apps.sprints.services.sandboxes.sandbox_say import NOT_YOURS
from apps.sprints.utils.enums import ProjectSessionKind, TaskRunKind
from apps.users.models import CustomUser

FREE_TASK = 'apps.sandboxes.tasks.free_sandbox'
STOP = 'apps.sprints.services.runs.task_run_service.TaskRunService.stop'


class SandboxesCase(APITestCase):
    """A project with an owner and a member, each with a chat, and ways to give them sandboxes and turns."""

    def setUp(self) -> None:
        self.project = seed_starter_project()
        self.owner = self.project.user
        self.member = CustomUser.objects.create_user(email='mo@example.com', password='hunter22', first_name='Mo')
        ProjectMembership.objects.create(project=self.project, user=self.member)
        self.owners_chat = self.chat(self.owner, 'Agreements app')
        self.members_chat = self.chat(self.member, 'Invoice export')
        self.url = f'/api/tasks/projects/{self.project.pk}/sandboxes'

    def chat(self, user, title: str, project=None) -> ProjectSession:
        return ProjectSession.objects.create(
            project=project or self.project, user=user, kind=ProjectSessionKind.CODE, agent_slug=AgentSlug.RAVI, title=title,
        )

    def sandbox(self, *, session=None, state=SandboxState.READY) -> Sandbox:
        project = session.project if session else self.project
        return Sandbox.objects.create(project=project, session=session, state=state, endpoint='http://box:1')

    def other_project(self, name: str, *, member=None) -> Project:
        """Another project of the same workspace, which the owner opens, and `member` too when given."""
        other = Project.objects.create(
            user=self.owner, organization=self.project.organization, name=name, archetype='startup-senior',
            specialization='fullstack', setup_path='new',
        )
        ProjectMembership.objects.get_or_create(project=other, user=self.owner)
        if member is not None:
            ProjectMembership.objects.create(project=other, user=member)
        return other

    def turn(self, session: ProjectSession) -> TaskRun:
        return TaskRun.objects.create(
            session=session, kind=TaskRunKind.TURN, state=TaskRunState.RUNNING, agent_slug=AgentSlug.RAVI,
        )

    def rows(self, user, scope: str = '') -> dict:
        self.client.force_authenticate(user)
        answer = self.client.get(self.url, {'scope': scope} if scope else {})
        self.assertEqual(answer.status_code, 200, answer.data)
        return answer.data

    def free(self, user, record: Sandbox, **body):
        self.client.force_authenticate(user)
        with self.captureOnCommitCallbacks(execute=True):
            return self.client.post(f'{self.url}/{record.pk}/free', body, format='json')

class ProjectSandboxesTests(SandboxesCase):
    def test_lists_the_sandboxes_up_with_what_they_run_for(self) -> None:
        mine = self.sandbox(session=self.owners_chat)
        self.sandbox(session=self.members_chat, state=SandboxState.SUSPENDED)
        data = self.rows(self.owner)
        self.assertEqual([row['id'] for row in data['sandboxes']], [str(mine.pk)])
        row = data['sandboxes'][0]
        self.assertEqual(
            (row['holder_kind'], row['holder_title'], row['owner_name'], row['is_busy'], row['can_free']),
            ('chat', 'Agreements app', self.owner.first_name, False, True),
        )
        self.assertEqual(data['in_use'], 1)

    def test_a_member_may_free_only_their_own_chats(self) -> None:
        self.sandbox(session=self.owners_chat)
        theirs = self.sandbox(session=self.members_chat)
        by_id = {row['id']: row for row in self.rows(self.member)['sandboxes']}
        self.assertTrue(by_id[str(theirs.pk)]['can_free'])
        others = next(row for key, row in by_id.items() if key != str(theirs.pk))
        self.assertEqual((others['can_free'], others['free_refusal']), (False, NOT_YOURS))

    def test_an_idle_sandbox_is_freed_at_once(self) -> None:
        record = self.sandbox(session=self.owners_chat)
        with mock.patch(FREE_TASK) as task:
            answer = self.free(self.owner, record)
        self.assertEqual((answer.status_code, answer.data['outcome']), (200, 'freeing'))
        task.delay.assert_called_once_with(sandbox_id=str(record.pk))

    def test_a_busy_sandbox_is_freed_only_by_stopping_its_turn(self) -> None:
        record = self.sandbox(session=self.members_chat)
        self.turn(self.members_chat)
        self.assertTrue(self.rows(self.owner)['sandboxes'][0]['is_busy'])
        with mock.patch(FREE_TASK) as task, mock.patch(STOP) as stop:
            refused = self.free(self.owner, record)
            self.assertEqual((refused.status_code, refused.data['detail']), (400, BUSY))
            stop.assert_not_called()
            answer = self.free(self.owner, record, stop_turn=True)
        self.assertEqual(answer.data['outcome'], 'stopping')
        stop.assert_called_once()
        self.assertEqual(stop.call_args.kwargs['task'], self.members_chat)
        task.apply_async.assert_called_once()

    def test_someone_elses_sandbox_is_not_freed(self) -> None:
        record = self.sandbox(session=self.owners_chat)
        with mock.patch(FREE_TASK) as task:
            answer = self.free(self.member, record)
        self.assertEqual((answer.status_code, answer.data['detail']), (400, NOT_YOURS))
        task.delay.assert_not_called()

    def test_work_that_is_not_a_turn_frees_itself(self) -> None:
        scanning = self.sandbox()
        SandboxOperation.objects.create(sandbox=scanning, kind=OperationKind.SCAN)
        row = self.rows(self.owner)['sandboxes'][0]
        self.assertEqual((row['is_busy'], row['can_free'], row['busy_with']), (True, False, 'scan'))
        self.assertIn('frees itself', row['free_refusal'])

    def test_other_projects_are_listed_by_scope_with_their_names(self) -> None:
        here = self.sandbox(session=self.owners_chat)
        billing = self.other_project('Billing')
        there = self.sandbox(session=self.chat(self.owner, 'Refunds', project=billing))
        ids = lambda data: {row['id'] for row in data['sandboxes']}  # noqa: E731
        self.assertEqual(ids(self.rows(self.owner)), {str(here.pk)})
        self.assertEqual(ids(self.rows(self.owner, 'others')), {str(there.pk)})
        everywhere = self.rows(self.owner, 'workspace')
        self.assertEqual(ids(everywhere), {str(here.pk), str(there.pk)})
        names = {row['id']: row['project_name'] for row in everywhere['sandboxes']}
        self.assertEqual(names[str(there.pk)], 'Billing')

    def test_projects_the_reader_cannot_open_are_left_out(self) -> None:
        hidden = self.other_project('Payroll')
        self.sandbox(session=self.chat(self.owner, 'Payslips', project=hidden))
        self.assertEqual(self.rows(self.member, 'workspace')['sandboxes'], [])

    def test_a_sandbox_in_another_project_is_freed_through_its_own(self) -> None:
        billing = self.other_project('Billing', member=self.member)
        record = self.sandbox(session=self.chat(self.member, 'Refunds', project=billing))
        self.client.force_authenticate(self.member)
        with mock.patch(FREE_TASK) as task, self.captureOnCommitCallbacks(execute=True):
            wrong = self.client.post(f'{self.url}/{record.pk}/free', {}, format='json')
            right = self.client.post(
                f'/api/tasks/projects/{billing.pk}/sandboxes/{record.pk}/free', {}, format='json',
            )
        self.assertEqual(wrong.status_code, 400)
        self.assertEqual((right.status_code, right.data['outcome']), (200, 'freeing'))
        task.delay.assert_called_once_with(sandbox_id=str(record.pk))

    def test_an_unknown_scope_is_refused(self) -> None:
        self.client.force_authenticate(self.owner)
        self.assertEqual(self.client.get(self.url, {'scope': 'everyone'}).status_code, 400)

    def test_someone_off_the_project_sees_nothing(self) -> None:
        stranger = CustomUser.objects.create_user(email='x@example.com', password='hunter22')
        self.client.force_authenticate(stranger)
        self.assertEqual(self.client.get(self.url).status_code, 404)


class WorkspaceSandboxesTests(SandboxesCase):
    """The workspace's settings list: every project's sandboxes, its count and whether it is full."""

    def workspace(self, user):
        self.client.force_authenticate(user)
        return self.client.get(f'/api/tasks/workspaces/{self.project.organization_id}/sandboxes')

    def test_lists_every_projects_sandboxes_with_who_works_in_them(self) -> None:
        other = self.other_project('Billing')
        here = self.sandbox(session=self.owners_chat)
        there = self.sandbox(session=self.chat(self.owner, 'Refunds', project=other))
        self.turn(self.owners_chat)
        answer = self.workspace(self.owner)
        self.assertEqual(answer.status_code, 200, answer.data)
        rows = {row['id']: row for row in answer.data['sandboxes']}
        self.assertEqual(set(rows), {str(here.pk), str(there.pk)})
        self.assertEqual(rows[str(there.pk)]['project_name'], 'Billing')
        self.assertTrue(rows[str(here.pk)]['agent_name'])
        self.assertEqual(rows[str(there.pk)]['agent_name'], '')
        self.assertEqual(answer.data['in_use'], 2)

    def test_says_when_every_machine_it_may_have_is_in_use(self) -> None:
        self.sandbox(session=self.owners_chat)
        self.sandbox(session=self.members_chat)
        with mock.patch('apps.sprints.flow.services.sandbox_capacity.SandboxCapacity.limit', return_value=2):
            full = self.workspace(self.owner).data
        with mock.patch('apps.sprints.flow.services.sandbox_capacity.SandboxCapacity.limit', return_value=3):
            room = self.workspace(self.owner).data
        self.assertEqual((full['is_full'], full['limit']), (True, 2))
        self.assertFalse(room['is_full'])

    def test_is_refused_to_someone_who_does_not_manage_the_machines(self) -> None:
        self.assertEqual(self.workspace(self.member).status_code, 403)
