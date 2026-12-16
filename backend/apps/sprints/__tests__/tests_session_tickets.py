"""The tickets a codebase chat works: handed to it from its composer, recorded on it, moved to In progress, and listed."""

from __future__ import annotations

from unittest import mock

from rest_framework.test import APITestCase

from apps.ai.agent_slugs import AgentSlug
from apps.previews.__tests__._factories import seed_starter_project
from apps.projects.models import ProjectMode

from apps.sprints.models import ProjectSession, SessionTicket, TaskMessage, TaskStatus
from apps.sprints.services.actor import ActorContext
from apps.sprints.services.chats.session_tickets import SessionTickets
from apps.sprints.utils.enums import ProjectSessionKind
from apps.sprints.__tests__.factories import make_sprint, make_task, write_chat_cases_for_ticket

DISPATCH = 'apps.sprints.services.runs.task_run_service.TaskRunService.dispatch'
TEAMMATE = 'apps.sprints.services.tasks.task_service.TaskService.default_teammate_for'


class SessionTicketsTests(APITestCase):
    def setUp(self) -> None:
        self.project = seed_starter_project()
        self.project.mode = ProjectMode.PROFESSIONAL
        self.project.ai_teammates_enabled = True
        self.project.save(update_fields=['mode', 'ai_teammates_enabled'])
        self.user = self.project.user
        self.client.force_authenticate(self.user)
        self.sprint = make_sprint(self.project)
        self.session = ProjectSession.objects.create(
            project=self.project, user=self.user, kind=ProjectSessionKind.CODE, agent_slug=AgentSlug.RAVI,
        )

    def hand_in(self, task, note: str = ''):
        with mock.patch(DISPATCH), mock.patch(TEAMMATE, return_value=AgentSlug.RAVI):
            return self.client.post(f'/api/project-sessions/{self.session.pk}/tickets/', {'task': str(task.pk), 'note': note}, format='json')

    def test_should_work_a_ticket_in_this_chat_and_start_it(self) -> None:
        task = make_task(self.sprint, title='Add the logout button', status=TaskStatus.TODO)

        answer = self.hand_in(task, note='Keep it on the header.')

        task.refresh_from_db()
        self.assertEqual(answer.status_code, 201, answer.data)
        self.assertEqual(task.status, TaskStatus.IN_PROGRESS)
        self.assertEqual(task.assignee_user, self.user)
        body = TaskMessage.objects.get(session=self.session).body
        self.assertTrue(body.startswith(f'Work on {task.code}: Add the logout button'))
        self.assertIn('Keep it on the header.', body)

    def test_should_hold_several_tickets_and_list_each_once(self) -> None:
        first = make_task(self.sprint, title='Add the logout button', status=TaskStatus.TODO)
        second = make_task(self.sprint, title='Show the version', status=TaskStatus.TODO)

        self.hand_in(first)
        self.hand_in(second)
        self.hand_in(first)
        listed = self.client.get(f'/api/project-sessions/{self.session.pk}/tickets/').json()

        self.assertEqual([each['title'] for each in listed], ['Add the logout button', 'Show the version'])
        self.assertEqual(listed[0]['status'], TaskStatus.IN_PROGRESS)
        self.assertEqual(SessionTicket.objects.filter(session=self.session).count(), 2)

    def test_should_tell_the_person_once_each_time_a_ticket_joins_their_chat(self) -> None:
        task = make_task(self.sprint, title='Add the logout button', status=TaskStatus.TODO)

        with mock.patch('apps.realtime_v2.bus.RealtimeBus.project_session.publish') as publish:
            self.hand_in(task)
            self.hand_in(task)

        changed = [call for call in publish.call_args_list if call.args[1] == 'tickets_changed']
        self.assertEqual(len(changed), 1)
        self.assertEqual(changed[0].kwargs['session_id'], str(self.session.pk))

    def test_should_leave_a_ticket_already_moving_where_it_is(self) -> None:
        task = make_task(self.sprint, status=TaskStatus.IN_REVIEW)

        self.hand_in(task)

        task.refresh_from_db()
        self.assertEqual(task.status, TaskStatus.IN_REVIEW)

    def test_should_refuse_a_ticket_of_another_project(self) -> None:
        other = seed_starter_project(email='other@example.com')
        task = make_task(make_sprint(other))

        self.assertEqual(self.hand_in(task).status_code, 404)

    def test_should_record_a_ticket_dropped_to_start_a_new_chat(self) -> None:
        task = make_task(self.sprint, status=TaskStatus.TODO)

        with mock.patch(DISPATCH), mock.patch(TEAMMATE, return_value=AgentSlug.RAVI):
            answer = self.client.post(
                '/api/project-sessions/task/',
                {'project': str(self.project.pk), 'kind': ProjectSessionKind.CODE, 'task': str(task.pk)}, format='json',
            )

        self.assertTrue(SessionTicket.objects.filter(session_id=answer.json()['id'], task=task).exists())

    def test_should_give_each_ticket_the_chats_pull_request_without_sending_it_to_review(self) -> None:
        working = make_task(self.sprint, status=TaskStatus.TODO)
        finished = make_task(self.sprint, status=TaskStatus.DONE)
        self.hand_in(working)
        SessionTicket.objects.create(session=self.session, task=finished, added_by=self.user)
        self.session.github_pr_url, self.session.github_pr_number = 'https://github.com/acme/app/pull/12', 12
        self.session.branch = 'chat/tidy-auth'

        with mock.patch('apps.github.services.code_review.ReviewDispatch.review') as reviewing:
            SessionTickets().link_pull_request(session=self.session, actor=ActorContext(user=self.user))

        working.refresh_from_db()
        finished.refresh_from_db()
        self.assertEqual(
            (working.github_pr_number, working.github_branch, working.status), (12, 'chat/tidy-auth', TaskStatus.IN_PROGRESS),
        )
        self.assertEqual((finished.github_pr_number, finished.status), (12, TaskStatus.DONE))
        reviewing.assert_not_called()

    def test_should_keep_a_tickets_own_pull_request_when_the_chat_pushes(self) -> None:
        own = make_task(self.sprint, status=TaskStatus.IN_PROGRESS)
        own.github_branch, own.github_pr_number = 'chat/tidy-auth-ldg-7', 31
        own.save(update_fields=['github_branch', 'github_pr_number'])
        SessionTicket.objects.create(session=self.session, task=own, added_by=self.user)
        self.session.branch = 'chat/tidy-auth'

        SessionTickets().carry_branch(session=self.session, actor=ActorContext(user=self.user))

        own.refresh_from_db()
        self.assertEqual((own.github_branch, own.github_pr_number), ('chat/tidy-auth-ldg-7', 31))

    def write_cases_for_a_ticket(self):
        return write_chat_cases_for_ticket(self.session, self.sprint, self.user)

    def test_should_link_a_test_case_written_in_the_chat_to_the_ticket_it_checks(self) -> None:
        worked = self.write_cases_for_a_ticket()

        cases = {case.title: case.ticket for case in self.session.qa_cases.all()}
        self.assertEqual(cases, {'Logs out': worked, 'Header still fits': None})

    def test_should_show_a_chats_case_on_the_ticket_it_checks_and_mark_it_there(self) -> None:
        worked = self.write_cases_for_a_ticket()
        case = self.session.qa_cases.get(title='Logs out')

        checklist = self.client.get(f'/api/tasks/{worked.pk}/qa/').json()
        opened = self.client.get(f'/api/tasks/{worked.pk}/qa/cases/{case.pk}/').json()
        marked = self.client.post(f'/api/tasks/{worked.pk}/qa/cases/{case.pk}/mark/', {'result': 'passed'}, format='json')

        self.assertEqual(([each['title'] for each in checklist['cases']], checklist['total']), (['Logs out'], 1))
        self.assertEqual((opened['position'], opened['total'], opened['ticket_code']), (1, 1, 'LDG-7'))
        self.assertEqual(marked.status_code, 200)
        case.refresh_from_db()
        self.assertEqual((case.result, case.session_id, case.task_id), ('passed', self.session.pk, None))

    def test_should_find_a_chats_ticket_by_its_code_in_any_case(self) -> None:
        worked = make_task(self.sprint, status=TaskStatus.IN_PROGRESS)
        worked.code = 'LDG-7'
        worked.save(update_fields=['code'])
        SessionTicket.objects.create(session=self.session, task=worked, added_by=self.user)

        self.assertEqual(SessionTickets().ticket(self.session, 'ldg-7'), worked)
        self.assertIsNone(SessionTickets().ticket(self.session, 'LDG-8'))

    def test_should_give_each_ticket_the_branch_the_chat_pushed_to(self) -> None:
        working = make_task(self.sprint, status=TaskStatus.IN_PROGRESS)
        SessionTicket.objects.create(session=self.session, task=working, added_by=self.user)
        self.session.branch = 'chat/tidy-auth'

        SessionTickets().carry_branch(session=self.session, actor=ActorContext(user=self.user))

        working.refresh_from_db()
        self.assertEqual((working.github_branch, working.github_pr_number), ('chat/tidy-auth', None))

    def test_should_give_a_ticket_handed_in_later_the_chats_branch_and_pull_request(self) -> None:
        self.session.branch, self.session.github_pr_number = 'chat/tidy-auth', 12
        self.session.github_pr_url = 'https://github.com/acme/app/pull/12'
        self.session.save(update_fields=['branch', 'github_pr_number', 'github_pr_url'])
        later = make_task(self.sprint, status=TaskStatus.TODO)

        self.hand_in(later)

        later.refresh_from_db()
        self.assertEqual((later.github_branch, later.github_pr_number), ('chat/tidy-auth', 12))

    def test_should_close_the_chats_tickets_when_its_pull_request_merges(self) -> None:
        open_one = make_task(self.sprint, status=TaskStatus.IN_REVIEW)
        dropped = make_task(self.sprint, status=TaskStatus.CANCELLED)
        for task in (open_one, dropped):
            SessionTicket.objects.create(session=self.session, task=task, added_by=self.user)

        SessionTickets().close_merged(self.session)

        open_one.refresh_from_db()
        dropped.refresh_from_db()
        self.assertEqual((open_one.status, dropped.status), (TaskStatus.DONE, TaskStatus.CANCELLED))

    def test_should_find_open_tickets_by_code_or_title_for_the_composer(self) -> None:
        wanted = make_task(self.sprint, title='Add the logout button', status=TaskStatus.TODO)
        make_task(self.sprint, title='Add the login page', status=TaskStatus.DONE)
        other = make_task(self.sprint, title='Show the version', status=TaskStatus.TODO)
        for code, task in (('S1-004', wanted), ('S1-007', other)):
            task.code = code
            task.save(update_fields=['code'])

        found = self.client.get('/api/tasks/', {'project': str(self.project.pk), 'search': 'add', 'is_open': 'true'}).json()
        by_code = self.client.get('/api/tasks/', {'project': str(self.project.pk), 'search': 's1-004'}).json()

        rows = found['results'] if isinstance(found, dict) else found
        self.assertEqual([each['title'] for each in rows], ['Add the logout button'])
        coded = by_code['results'] if isinstance(by_code, dict) else by_code
        self.assertEqual([each['id'] for each in coded], [str(wanted.pk)])

    def test_should_choose_the_base_branch_before_the_first_push_only(self) -> None:
        url = f'/api/project-sessions/{self.session.pk}/base-branch/'

        chosen = self.client.post(url, {'base_branch': 'develop'}, format='json')
        self.session.refresh_from_db()
        self.assertEqual((chosen.status_code, self.session.base_branch), (200, 'develop'))

        self.assertEqual(self.client.post(url, {'base_branch': '../main'}, format='json').status_code, 400)

        self.session.branch = 'agent/abc'
        self.session.save(update_fields=['branch'])
        refused = self.client.post(url, {'base_branch': 'main'}, format='json')
        self.assertEqual(refused.status_code, 400)

    def test_should_find_the_persons_chats_that_worked_a_ticket_latest_first(self) -> None:
        task = make_task(self.sprint, title='Add the logout button', status=TaskStatus.TODO)
        other = make_task(self.sprint, title='Show the version', status=TaskStatus.TODO)
        agent_chat = ProjectSession.objects.create(project=self.project, user=self.user, kind=ProjectSessionKind.AGENT, agent_slug=AgentSlug.RAVI)
        SessionTicket.objects.create(session=agent_chat, task=task, added_by=self.user)
        SessionTicket.objects.create(session=self.session, task=task, added_by=self.user)

        def found(ticket, **more):
            asked = {'project': str(self.project.pk), 'task': str(ticket.pk), **more}
            return [each['id'] for each in self.client.get('/api/project-sessions/worked-on/', asked).json()]

        self.assertEqual(found(task, kind='agent'), [str(agent_chat.pk)])
        self.assertEqual(found(task, kind='code'), [str(self.session.pk)])
        self.assertEqual(found(other, kind='agent'), [])

    def test_should_carry_the_persons_own_studio_chat_on_the_ticket_and_never_push_it_to_the_project(self) -> None:
        from apps.sprints.serializers.task import TaskLiveSerializer

        task = make_task(self.sprint, title='Add the logout button', status=TaskStatus.TODO)
        self.assertIsNone(self.client.get(f'/api/tasks/{task.pk}/').json()['chat_session_id'])

        agent_chat = ProjectSession.objects.create(project=self.project, user=self.user, kind=ProjectSessionKind.AGENT, agent_slug=AgentSlug.RAVI)
        SessionTicket.objects.create(session=agent_chat, task=task, added_by=self.user)

        self.assertEqual(self.client.get(f'/api/tasks/{task.pk}/').json()['chat_session_id'], str(agent_chat.pk))
        self.assertNotIn('chat_session_id', TaskLiveSerializer(task).data)
