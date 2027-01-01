"""A person's chat with the DevOps teammate on a project, not tied to a ticket: its turns, and the tools it reads with."""

from __future__ import annotations

import uuid
from unittest import mock

from django.urls import reverse
from rest_framework.test import APITestCase

from apps.ai.__tests__._stand_in_team import StandInTeam
from apps.ai.agent_slugs import AgentSlug
from apps.ai.models import ConversationKind
from apps.previews.__tests__._factories import seed_starter_project, seed_user
from apps.previews.enums import VariableTarget
from apps.previews.services import PreviewVariables
from apps.sandboxes.enums import SandboxState
from apps.sandboxes.models import Sandbox
from apps.sandboxes.services.git_gate import GitGrants
from apps.deployments.services import DeploySetups, DeployTargets
from apps.projects.models import ProjectMembership

from apps.sprints.models import ProjectSession, Task, TaskMessage, TaskRun, TaskRunState, TaskStatus
from apps.sprints.services.__tests__._factories import seed_sprint
from apps.sprints.services.runs.stage_turn import StageTurn
from apps.sprints.services.chats.project_session_service import ProjectSessionService
from apps.sprints.services.task_work.session_prompt import SessionPrompt
from apps.sprints.services.task_work.steps.session_work import SessionWork
from apps.sprints.services.task_work.step_context import StepContext
from apps.sprints.utils.enums import ProjectSessionKind
from apps.sprints.utils.subject_ids import ids_of


class ProjectSessionApiTests(StandInTeam, APITestCase):
    def setUp(self) -> None:
        self.project = seed_starter_project()
        self.client.force_authenticate(self.project.user)
        self.session = ProjectSessionService().start(self.project, self.project.user, ProjectSessionKind.DEVOPS)

    def url(self, rest: str = '') -> str:
        return f'/api/project-sessions/{self.session.pk}/{rest}'

    def test_should_start_one_turn_as_the_devops_teammate_and_hand_it_later_messages(self) -> None:
        with mock.patch('apps.sprints.services.runs.task_run_service.TaskRunService.dispatch'):
            first = self.client.post(self.url('messages/'), {'body': 'Why did the last deploy fail?'}, format='json')
            second = self.client.post(self.url('messages/'), {'body': 'And the one before?'}, format='json')

        runs = list(TaskRun.objects.filter(session__project=self.project))
        self.assertEqual((first.status_code, second.status_code), (201, 201))
        self.assertEqual([(run.agent_slug, run.task_id) for run in runs], [(AgentSlug.YUSUF, None)])
        self.assertEqual(TaskMessage.objects.filter(session__project=self.project, delivered_at__isnull=True).count(), 2)
        self.assertEqual(len(self.client.get(self.url('messages/')).json()), 2)
        self.assertEqual(len(self.client.get(self.url('runs/')).json()), 1)
        self.assertEqual(self.client.get(self.url()).json()['title'], 'Why did the last deploy fail?')

    def test_should_start_a_chat_as_the_agents_when_no_kind_is_named(self) -> None:
        started = self.client.post('/api/project-sessions/', {'project': str(self.project.pk)}, format='json').json()

        self.assertEqual((started['kind'], started['agent_slug']), ('agent', AgentSlug.MAYA))

    def test_should_make_the_chat_with_the_id_its_draft_had(self) -> None:
        draft = str(uuid.uuid4())
        body = {'project': str(self.project.pk), 'kind': 'agent', 'id': draft}

        started = self.client.post('/api/project-sessions/', body, format='json')
        again = self.client.post('/api/project-sessions/', body, format='json')

        self.assertEqual((started.status_code, started.json()['id']), (201, draft))
        self.assertEqual(again.json()['id'], draft)
        self.assertEqual(ProjectSession.objects.filter(pk=draft).count(), 1)

    def test_should_refuse_a_draft_id_that_is_someone_elses_chat(self) -> None:
        other = seed_user('kofi@example.com')
        taken = ProjectSessionService().start(self.project, other, ProjectSessionKind.AGENT)

        body = {'project': str(self.project.pk), 'kind': 'agent', 'id': str(taken.pk)}
        refused = self.client.post('/api/project-sessions/', body, format='json')

        self.assertEqual(refused.status_code, 400)
        self.assertEqual(ProjectSession.objects.get(pk=taken.pk).user, other)

    def test_should_start_an_empty_chat_and_end_the_open_session_of_the_last(self) -> None:
        TaskRun.objects.create(session=self.session, agent_slug=AgentSlug.YUSUF)

        devops = {'project': str(self.project.pk), 'kind': 'devops'}
        new = self.client.post('/api/project-sessions/', devops, format='json').json()
        history = self.client.get('/api/project-sessions/', devops).json()

        self.assertEqual([each['id'] for each in history], [new['id'], str(self.session.pk)])
        self.assertIsNone(TaskRun.objects.filter(session=self.session, state__in=['queued', 'running']).first())

    def test_should_list_each_chat_with_where_its_latest_run_stands(self) -> None:
        devops = {'project': str(self.project.pk), 'kind': 'devops'}
        self.assertIsNone(self.client.get('/api/project-sessions/', devops).json()[0]['latest_run'])

        TaskRun.objects.create(session=self.session, agent_slug=AgentSlug.YUSUF, state='failed')
        TaskRun.objects.create(session=self.session, agent_slug=AgentSlug.YUSUF, state='running', phase='ready')

        latest = self.client.get('/api/project-sessions/', devops).json()[0]['latest_run']
        self.assertEqual((latest['state'], latest['phase'], latest['end_asked_at']), ('running', 'ready', None))

    def test_should_take_a_deleted_chat_out_of_the_history_and_its_sandbox_away(self) -> None:
        with mock.patch('apps.sandboxes.tasks.discard_task_sandboxes.delay') as discarding, \
                self.captureOnCommitCallbacks(execute=True):
            deleted = self.client.delete(self.url())

        history = self.client.get('/api/project-sessions/', {'project': str(self.project.pk)}).json()
        self.assertEqual((deleted.status_code, history), (204, []))
        self.assertEqual(self.client.get(self.url()).status_code, 404)
        discarding.assert_called_once_with(session_id=str(self.session.pk))

    def test_should_keep_code_chats_apart_and_start_them_with_maya_on_a_studio_branch(self) -> None:
        body = {'project': str(self.project.pk), 'kind': 'code'}

        code = self.client.post('/api/project-sessions/', body, format='json').json()
        code_history = self.client.get('/api/project-sessions/', body).json()
        devops_history = self.client.get('/api/project-sessions/', {'project': str(self.project.pk), 'kind': 'devops'}).json()

        self.assertEqual((code['kind'], code['agent_slug']), ('code', AgentSlug.MAYA))
        self.assertEqual([each['id'] for each in code_history], [code['id']])
        self.assertEqual([each['id'] for each in devops_history], [str(self.session.pk)])
        session = ProjectSession.objects.get(pk=code['id'])
        self.assertTrue(StepContext.work(TaskRun(session=session)).github_branch.startswith('studio/'))

    def test_should_give_a_code_chat_to_another_teammate_but_keep_devops_with_yusuf(self) -> None:
        code = ProjectSessionService().start(self.project, self.project.user, ProjectSessionKind.CODE)

        changed = self.client.post(f'/api/project-sessions/{code.pk}/teammate/', {'agent_slug': 'ravi'}, format='json')
        refused = self.client.post(self.url('teammate/'), {'agent_slug': 'ravi'}, format='json')
        unknown = self.client.post(f'/api/project-sessions/{code.pk}/teammate/', {'agent_slug': 'nobody'}, format='json')

        self.assertEqual(changed.json()['agent_slug'], 'ravi')
        self.assertEqual((refused.status_code, unknown.status_code), (400, 400))

    def test_should_start_a_chat_with_a_teammate_as_the_agents_and_list_their_chats(self) -> None:
        url = '/api/project-sessions/with/'
        project = str(self.project.pk)

        with_ravi = self.client.post(url, {'project': project, 'agent_slug': 'ravi'}, format='json').json()
        with_aleks = self.client.post(url, {'project': project, 'agent_slug': AgentSlug.ALEKS}, format='json').json()
        unknown = self.client.post(url, {'project': project, 'agent_slug': 'nobody'}, format='json')
        ravis = self.client.get(url, {'project': project, 'agent_slug': 'ravi'}).json()
        yusufs = self.client.get(url, {'project': project, 'agent_slug': AgentSlug.YUSUF}).json()
        yusuf_code = self.client.post(url, {'project': project, 'agent_slug': AgentSlug.YUSUF, 'kind': 'code'}, format='json').json()
        yusufs_code = self.client.get(url, {'project': project, 'agent_slug': AgentSlug.YUSUF, 'kind': 'code'}).json()

        self.assertEqual((with_ravi['kind'], with_ravi['agent_slug']), ('agent', 'ravi'))
        self.assertEqual((with_aleks['kind'], with_aleks['agent_slug']), ('agent', AgentSlug.ALEKS))
        self.assertEqual(unknown.status_code, 400)
        self.assertFalse(ProjectSession.objects.filter(project=self.project, agent_slug='nobody').exists())
        self.assertEqual([each['id'] for each in ravis], [with_ravi['id']])
        self.assertEqual([each['id'] for each in yusufs], [str(self.session.pk)])
        self.assertEqual((yusuf_code['kind'], yusuf_code['agent_slug']), ('code', AgentSlug.YUSUF))
        self.assertEqual([each['id'] for each in yusufs_code], [yusuf_code['id']])

    def test_should_list_every_chat_of_the_persons_of_every_kind_and_no_one_elses(self) -> None:
        code = ProjectSessionService().start(self.project, self.project.user, ProjectSessionKind.CODE)
        ProjectSessionService().start(self.project, seed_user(), ProjectSessionKind.CODE)

        mine = self.client.get('/api/project-sessions/mine/', {'project': str(self.project.pk)}).json()

        self.assertEqual([each['id'] for each in mine], [str(code.pk), str(self.session.pk)])

    def test_should_start_a_security_chat_with_aleks_on_a_security_branch_and_keep_him(self) -> None:
        security = self.client.post('/api/project-sessions/', {'project': str(self.project.pk), 'kind': 'security'}, format='json').json()

        refused = self.client.post(f"/api/project-sessions/{security['id']}/teammate/", {'agent_slug': 'ravi'}, format='json')

        self.assertEqual((security['kind'], security['agent_slug'], refused.status_code), ('security', AgentSlug.ALEKS, 400))
        session = ProjectSession.objects.get(pk=security['id'])
        self.assertTrue(StepContext.work(TaskRun(session=session)).github_branch.startswith('security/'))

    def test_should_show_no_changes_before_the_chats_first_push_then_its_branch_against_the_default(self) -> None:
        before = self.client.get(self.url('pr/files/'))
        ProjectSession.objects.filter(pk=self.session.pk).update(branch='studio/abc')
        with mock.patch('apps.github.services.task_pr_service.TaskPrService.branch_files', return_value=[]) as compare:
            after = self.client.get(self.url('pr/files/'))

        self.assertEqual((before.status_code, before.json()), (200, []))
        self.assertEqual(after.status_code, 200)
        self.assertEqual(compare.call_args.args[0].branch, 'studio/abc')

    def test_should_read_the_chats_own_branch_as_files(self) -> None:
        from apps.projects.services.codebase_file_service import CodebaseFileService

        empty = CodebaseFileService.listing('', [])
        with mock.patch('apps.github.services.task_branch_files.TaskBranchFiles.list_dir', return_value=empty) as list_dir:
            answer = self.client.get(self.url('branch/entries/'))

        self.assertEqual(answer.status_code, 200)
        self.assertEqual(list_dir.call_args.args[0].pk, self.session.pk)

    def test_should_not_show_one_persons_chats_to_another(self) -> None:
        other = seed_user('teammate@example.com')
        ProjectSession.objects.filter(pk=self.session.pk).update(user=other)

        self.assertEqual(self.client.get(self.url()).status_code, 404)

    def test_should_report_what_the_sessions_turns_used(self) -> None:
        answer = self.client.get(self.url('usage/'))

        self.assertEqual(answer.status_code, 200)
        self.assertEqual(answer.json()['total']['calls'], 0)

    def test_should_say_when_nothing_waits_for_a_machine(self) -> None:
        answer = self.client.post(self.url('retry/'))

        self.assertEqual(answer.status_code, 400)
        self.assertIn('waiting for a machine', answer.content.decode())

    def test_should_list_the_sessions_sandboxes_and_rebuild_one(self) -> None:
        session = self.session
        Sandbox.objects.create(project=self.project, session=session, state=SandboxState.READY)

        listed = self.client.get(self.url('sandboxes/')).json()
        with mock.patch('apps.sandboxes.tasks.rebuild_task_sandbox.delay') as rebuilding, self.captureOnCommitCallbacks(execute=True):
            rebuilt = self.client.post(self.url('sandbox/rebuild/'))

        self.assertEqual((listed['session_id'], listed['task_id'], len(listed['machines'])), (str(session.pk), None, 1))
        self.assertEqual(rebuilt.json(), {'outcome': 'starting'})
        rebuilding.assert_called_once_with(session_id=str(session.pk))

    def test_should_refuse_someone_not_on_the_project(self) -> None:
        self.client.force_authenticate(seed_user('stranger@example.com'))

        self.assertIn(self.client.get('/api/project-sessions/', {'project': str(self.project.pk)}).status_code, (403, 404))
        self.assertEqual(self.client.get(self.url()).status_code, 404)

    def test_should_let_a_member_who_does_not_manage_the_project_chat_with_the_agent(self) -> None:
        member = seed_user('ama@example.com')
        ProjectMembership.objects.create(project=self.project, user=member)
        self.client.force_authenticate(member)

        started = self.client.post('/api/project-sessions/', {'project': str(self.project.pk), 'kind': 'agent'}, format='json')
        listed = self.client.get('/api/project-sessions/', {'project': str(self.project.pk), 'kind': 'agent'})

        self.assertEqual(started.status_code, 201)
        self.assertEqual(self.client.get(f"/api/project-sessions/{started.json()['id']}/").status_code, 200)
        self.assertEqual([each['id'] for each in listed.json()], [started.json()['id']])

    def test_should_keep_devops_and_security_chats_for_whoever_manages_the_project(self) -> None:
        member = seed_user('ama@example.com')
        ProjectMembership.objects.create(project=self.project, user=member)
        kept = ProjectSessionService().start(self.project, member, ProjectSessionKind.DEVOPS)
        self.client.force_authenticate(member)

        for kind in ('devops', 'security'):
            self.assertEqual(self.client.post('/api/project-sessions/', {'project': str(self.project.pk), 'kind': kind}, format='json').status_code, 403)
        self.assertEqual(self.client.get(f'/api/project-sessions/{kept.pk}/').status_code, 403)


class SessionRunContextTests(StandInTeam, APITestCase):
    def setUp(self) -> None:
        self.project = seed_starter_project()
        self.session = ProjectSessionService().start(self.project, self.project.user, ProjectSessionKind.DEVOPS)
        self.run = TaskRun.objects.create(session=self.session, agent_slug=AgentSlug.YUSUF)

    def test_should_answer_for_the_session_where_a_ticket_run_reads_its_ticket(self) -> None:
        work = StepContext.work(self.run)

        self.assertEqual((StepContext.owner(self.run), StepContext.project(self.run)), (self.project.user, self.project))
        self.assertEqual(work.github_branch, f'devops/{str(self.session.pk)[:8]}')
        self.assertEqual(ids_of(self.run), {'session_id': self.session.pk})
        self.assertFalse(StepContext.pushed_before(self.run))

    def test_should_write_its_replies_in_a_conversation_of_its_own(self) -> None:
        conversation = StepContext.conversation_of(self.run)

        self.assertEqual((conversation.kind, conversation.project_id), (ConversationKind.PROJECT_SESSION, self.project.pk))
        self.assertEqual(StepContext.conversation_of(self.run).pk, conversation.pk)

    def test_should_open_a_code_chat_with_the_code_brief(self) -> None:
        first = SessionPrompt.build(kind=ProjectSessionKind.CODE, project=self.project, messages=['Add dark mode'])

        self.assertIn("this chat's own branch", first)
        self.assertNotIn('deploying', first)

    def test_should_open_a_security_chat_with_the_security_brief(self) -> None:
        first = SessionPrompt.build(kind=ProjectSessionKind.SECURITY, project=self.project, messages=['Fix the worst'])

        self.assertIn('`security_findings`', first)
        self.assertIn('make sure nothing broke', first)

    def test_should_open_with_the_devops_brief_and_the_words_as_written(self) -> None:
        first = SessionPrompt.build(kind=ProjectSessionKind.DEVOPS, project=self.project, messages=['Why is staging down?'])

        self.assertIn('deploying this project', first)
        self.assertIn('Why is staging down?', first)

    def test_should_open_an_agent_chat_with_every_area_and_the_page_it_is_on(self) -> None:
        first = SessionPrompt.build(kind=ProjectSessionKind.AGENT, project=self.project, messages=['Are we on track?'])

        for heading in ('## Sprints and tickets', '## Code', '## Docs', '## Infrastructure and deploys', '## Security'):
            self.assertIn(heading, first)
        self.assertIn('follows them around the app', first)
        self.assertIn('Are we on track?', first)

    def test_should_give_an_agent_chat_its_own_branch_and_a_teammate_who_can_change(self) -> None:
        session = ProjectSessionService().start(self.project, self.project.user, ProjectSessionKind.AGENT)

        self.assertEqual(session.agent_slug, 'maya')
        self.assertTrue(SessionWork.of(session).github_branch.startswith('agent/'))
        ProjectSessionService().change_teammate(session, 'naledi')
        self.assertEqual(session.agent_slug, 'naledi')


class SessionToolsTests(APITestCase):
    def setUp(self) -> None:
        self.project = seed_starter_project()
        session = ProjectSessionService().start(self.project, self.project.user, ProjectSessionKind.DEVOPS)
        sandbox = Sandbox.objects.create(project=self.project, session=session, state=SandboxState.READY)
        # `<gate>/<token>/agent`: the token the session's tools call with.
        self.token = GitGrants().open(sandbox=sandbox, branch='devops/x').agent_tools_url.rstrip('/').split('/')[-2]

    def ask(self, name: str, **data) -> tuple[int, str]:
        answer = self.client.post(reverse('session-tool', kwargs={'token': self.token, 'name': name}), data, format='json')
        return answer.status_code, answer.content.decode()

    def test_should_read_the_deploy_setup_in_a_chat_about_no_ticket(self) -> None:
        DeployTargets.create(DeploySetups.of(self.project), name='Staging', kind='staging')

        status, text = self.ask('deployments')

        self.assertEqual(status, 200)
        self.assertIn('Compose file', text)

    def test_should_refuse_a_tickets_tool_where_there_is_no_ticket(self) -> None:
        status, text = self.ask('post_review', summary='Fine.', findings=[])

        self.assertEqual(status, 409)
        self.assertIn("ticket's chat", text)

    def stage_turn(self, role: str) -> Task:
        """A stage turn under way in the chat, asked about a ticket in `role`'s part."""
        ticket = Task.objects.create(sprint=seed_sprint(self.project), code='TST-1', title='Ticket', status=TaskStatus.REVIEW)
        TaskRun.objects.create(
            session=ProjectSession.objects.get(project=self.project), agent_slug='lars', state=TaskRunState.RUNNING,
            flow={**StageTurn.reviewer(ticket, 'lars'), 'role': role},
        )
        return ticket

    def test_should_work_on_the_ticket_a_stage_turn_in_the_chat_was_asked_about(self) -> None:
        self.stage_turn('reviewer')

        status, text = self.ask('post_review', summary='Fine.', findings=[])

        # Past the ticket check, to the ticket's own answer: it has no pull request.
        self.assertEqual(status, 409)
        self.assertIn('No pull request is linked', text)

    def test_should_save_a_stage_turns_test_cases_in_the_chat_it_runs_in(self) -> None:
        self.stage_turn('tester')
        case = {'kind': 'ticket', 'title': 'Opens', 'steps': 'Open it.', 'expected': 'It opens.', 'ticket': 'TST-1'}

        status, text = self.ask('save_test_cases', cases=[case])

        self.assertEqual(status, 200, text)
        self.assertIn("Saved 1 test case to the chat's QA checklist", text)

    def test_should_show_variables_without_a_secrets_value(self) -> None:
        staging = DeployTargets.of(DeploySetups.of(self.project), 'staging') or DeployTargets.create(DeploySetups.of(self.project), name='Staging', kind='staging')
        PreviewVariables().create(self.project, target=VariableTarget.COMPOSE, key='DEBUG', value='1', is_secret=False, deploy_target=staging)
        PreviewVariables().create(self.project, target=VariableTarget.COMPOSE, key='API_KEY', value='sk-123456', is_secret=True, deploy_target=staging)

        status, text = self.ask('variables')

        self.assertEqual(status, 200)
        self.assertIn('DEBUG = 1', text)
        self.assertIn('API_KEY = (secret, hidden)', text)
        self.assertNotIn('sk-123456', text)
