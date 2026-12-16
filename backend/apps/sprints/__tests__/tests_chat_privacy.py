"""A ticket's chat with its teammate is whoever started it's alone: not other members', not the project's managers',
not a later assignee's, who starts a chat of their own."""

from __future__ import annotations

from unittest import mock

from django.test import SimpleTestCase
from rest_framework.test import APITestCase

from apps.projects.models import ProjectMembership
from apps.realtime_v2.audience import Audience

from apps.sprints.models import TaskMessage, TaskRun, TaskRunState
from apps.sprints.services.__tests__._factories import seed_teammate_task, seed_user
from apps.sprints.services.chats.chat_privacy import ChatPrivacy
from apps.sprints.services.chats.task_chats import TaskChats
from apps.sprints.services.runs.task_run_service import TaskRunService
from apps.sprints.utils.enums import TaskRunKind

STEPS = 'apps.sprints.services.task_work.RunTrailArchive.steps'


class ChatPrivacyEndpointTests(APITestCase):
    """The project's owner manages it; the ticket is a member's."""

    def setUp(self) -> None:
        self.manager, self.project, self.task = seed_teammate_task()
        self.owner = seed_user('owner@example.com')
        ProjectMembership.objects.create(project=self.project, user=self.owner)
        self.task.assignee_user = self.owner
        self.task.save(update_fields=['assignee_user'])
        self.chat = TaskChats.start(self.task, self.owner)
        TaskMessage.objects.create(task=self.task, chat=self.chat, author=self.owner, body='Keep it in the router.')
        self.run = TaskRun.objects.create(
            task=self.task, chat=self.chat, kind=TaskRunKind.TURN, state=TaskRunState.RUNNING,
            message='Keep it in the router.', summary='Moved it into the router.',
        )

    def _as(self, user) -> None:
        self.client.force_authenticate(user=user)

    def test_should_show_the_chat_to_its_owner(self) -> None:
        self._as(self.owner)

        answer = self.client.get(f'/api/tasks/{self.task.id}/messages/')

        self.assertEqual(answer.status_code, 200)
        self.assertEqual([each['body'] for each in answer.data], ['Keep it in the router.'])

    def test_should_keep_the_chat_from_the_project_manager(self) -> None:
        self._as(self.manager)

        self.assertEqual(self.client.get(f'/api/tasks/{self.task.id}/messages/').status_code, 403)
        self.assertEqual(self.client.post(f'/api/tasks/{self.task.id}/messages/', {'body': 'hi'}, format='json').status_code, 403)

    def test_should_show_where_the_runs_stand_without_their_chat_to_anyone_else(self) -> None:
        self._as(self.manager)

        with mock.patch(STEPS, return_value=[{'seq': 1, 'line': 'Reading the router.'}]):
            run = self.client.get(f'/api/tasks/{self.task.id}/runs/').data[0]

        self.assertEqual(run['state'], TaskRunState.RUNNING)
        self.assertEqual((run['message'], run['summary'], run['steps']), ('', '', []))

    def test_should_show_the_runs_whole_to_their_owner(self) -> None:
        self._as(self.owner)

        with mock.patch(STEPS, return_value=[{'seq': 1, 'line': 'Reading the router.'}]):
            run = self.client.get(f'/api/tasks/{self.task.id}/runs/').data[0]

        self.assertEqual(run['summary'], 'Moved it into the router.')
        self.assertEqual(len(run['steps']), 1)

    def test_should_keep_a_step_detail_from_anyone_else(self) -> None:
        self._as(self.manager)

        answer = self.client.get(f'/api/tasks/{self.task.id}/runs/{self.run.id}/output/toolu_1/')

        self.assertEqual(answer.status_code, 403)

    def test_should_send_a_move_whole_to_the_owner_and_its_public_form_to_everyone_else(self) -> None:
        with mock.patch('apps.realtime_v2.RealtimeBus') as bus, mock.patch(STEPS, return_value=[]), \
                self.captureOnCommitCallbacks(execute=True):
            TaskRunService().announce(self.run, ticket=False)

        owner_call = bus.task_work.publish_to_owner.call_args
        others_call = bus.task_work.publish_to_others.call_args
        self.assertEqual(owner_call.args[1], self.owner.pk)
        self.assertEqual(owner_call.kwargs['run']['summary'], 'Moved it into the router.')
        self.assertEqual(others_call.args[1], self.owner.pk)
        self.assertEqual(others_call.kwargs['run']['summary'], '')

    def test_should_send_a_message_to_the_owner_alone(self) -> None:
        from apps.sprints.services import TaskMessageService

        message = TaskMessage.objects.first()
        with mock.patch('apps.realtime_v2.RealtimeBus') as bus:
            TaskMessageService.announce(message)

        self.assertEqual(bus.task_work.publish_to_owner.call_args.args[1:3], (self.owner.pk, 'message'))
        bus.task_work.publish.assert_not_called()



class ReassignedChatTests(APITestCase):
    """The ticket moves from the one who started its chat to someone else."""

    def setUp(self) -> None:
        self.manager, self.project, self.task = seed_teammate_task()
        self.first = seed_user('first@example.com')
        self.second = seed_user('second@example.com')
        for user in (self.first, self.second):
            ProjectMembership.objects.create(project=self.project, user=user)
        self.task.assignee_user = self.first
        self.task.save(update_fields=['assignee_user'])
        self.chat = TaskChats.start(self.task, self.first)
        TaskMessage.objects.create(task=self.task, chat=self.chat, author=self.first, body='Keep it in the router.')
        self.task.assignee_user = self.second
        self.task.save(update_fields=['assignee_user'])
        self.url = f'/api/tasks/{self.task.id}'

    def test_should_keep_the_chat_from_the_new_assignee(self) -> None:
        self.client.force_authenticate(user=self.second)

        self.assertEqual(self.client.get(f'{self.url}/messages/').status_code, 403)
        state = self.client.get(f'{self.url}/chat/').data
        self.assertEqual((state['mine'], state['can_start'], state['owner']['id']), (False, True, self.first.pk))

    def test_should_keep_the_chat_its_starter_s_after_the_ticket_moves(self) -> None:
        self.client.force_authenticate(user=self.first)

        answer = self.client.get(f'{self.url}/messages/')

        self.assertEqual([each['body'] for each in answer.data], ['Keep it in the router.'])

    def test_should_give_the_new_assignee_a_fresh_chat_of_their_own(self) -> None:
        self.client.force_authenticate(user=self.second)

        state = self.client.post(f'{self.url}/chat/').data

        self.assertTrue(state['mine'])
        self.assertEqual(self.client.get(f'{self.url}/messages/').data, [])
        fresh = TaskChats.current(self.task)
        self.assertNotEqual(fresh.session_key, self.chat.session_key)

    def test_should_keep_the_starter_out_of_the_new_chat(self) -> None:
        self.client.force_authenticate(user=self.second)
        self.client.post(f'{self.url}/chat/')
        self.client.force_authenticate(user=self.first)

        self.assertEqual(self.client.get(f'{self.url}/messages/').status_code, 403)

    def test_should_show_everyone_who_is_on_the_ticket_and_nothing_they_said(self) -> None:
        self.client.force_authenticate(user=self.second)
        self.client.post(f'{self.url}/chat/')

        chats = self.client.get(f'{self.url}/chat/').data['chats']

        self.assertEqual([each['owner']['id'] for each in chats], [self.first.pk, self.second.pk])
        self.assertEqual([each['is_current'] for each in chats], [False, True])
        self.assertEqual(set(chats[0]), {'id', 'owner', 'started_at', 'last_active_at', 'is_working', 'is_current'})

    def test_should_let_only_the_assignee_start_a_chat_of_their_own(self) -> None:
        self.client.force_authenticate(user=self.manager)

        self.assertEqual(self.client.post(f'{self.url}/chat/').status_code, 400)
        self.assertFalse(self.client.get(f'{self.url}/chat/').data['can_start'])

class ChatPrivacyRuleTests(SimpleTestCase):
    def test_should_take_the_chat_out_of_a_run_and_keep_where_it_stands(self) -> None:
        public = ChatPrivacy.public_run({'id': 'r', 'state': 'running', 'message': 'hi', 'summary': 'done', 'conversation': 'c', 'steps': [1]})

        self.assertEqual(public, {'id': 'r', 'state': 'running', 'message': '', 'summary': '', 'conversation': None, 'steps': [], 'connectors': []})


class AudienceTests(SimpleTestCase):
    def test_should_reach_everyone_without_an_audience(self) -> None:
        self.assertTrue(Audience.admits({'frame': {}}, 3))

    def test_should_reach_only_the_one_it_is_for(self) -> None:
        message = Audience.only(3).as_message()

        self.assertTrue(Audience.admits(message, 3))
        self.assertFalse(Audience.admits(message, 4))

    def test_should_reach_everyone_but_the_one_it_leaves_out(self) -> None:
        message = Audience.all_but(3).as_message()

        self.assertFalse(Audience.admits(message, 3))
        self.assertTrue(Audience.admits(message, 4))

    def test_should_send_nothing_to_an_owner_nobody_is(self) -> None:
        from apps.realtime_v2.topic import Topic
        from apps.realtime_v2.utils import ChannelKind, EventType

        with mock.patch('apps.realtime_v2.topic.ChannelPublisher.publish') as publish:
            Topic(EventType.TASK_WORK, ChannelKind.PROJECT).publish_to_owner('p', None, 'message')

        publish.assert_not_called()
