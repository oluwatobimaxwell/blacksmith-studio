"""A chat's history read a page at a time: its newest turns up to a moment, and what was said among them."""

from __future__ import annotations

from datetime import UTC, datetime, timedelta

from rest_framework.test import APITestCase

from apps.ai.__tests__._stand_in_team import StandInTeam
from apps.ai.agent_slugs import AgentSlug
from apps.previews.__tests__._factories import seed_starter_project
from apps.projects.models import ProjectMembership
from apps.sprints.models import TaskMessage, TaskRun
from apps.sprints.services.__tests__._factories import seed_teammate_task, seed_user
from apps.sprints.services.chats.project_session_service import ProjectSessionService
from apps.sprints.services.chats.task_chats import TaskChats
from apps.sprints.utils.enums import ProjectSessionKind

START = datetime(2026, 9, 24, 10, 0, tzinfo=UTC)


def at(minute: int) -> datetime:
    return START + timedelta(minutes=minute)


class SessionHistoryTests(StandInTeam, APITestCase):
    """Each turn answers the message a minute before it: message n at minute 2n, its turn at minute 2n + 1."""

    def setUp(self) -> None:
        self.project = seed_starter_project()
        self.client.force_authenticate(user=self.project.user)
        self.session = ProjectSessionService().start(self.project, self.project.user, ProjectSessionKind.DEVOPS)
        for n in range(5):
            message = TaskMessage.objects.create(session=self.session, author=self.project.user, body=f'ask {n}')
            run = TaskRun.objects.create(
                session=self.session, agent_slug=AgentSlug.YUSUF, message=f'turn {n}', state='succeeded',
            )
            TaskMessage.objects.filter(pk=message.pk).update(created_at=at(2 * n))
            TaskRun.objects.filter(pk=run.pk).update(created_at=at(2 * n + 1))

    def history(self, **query: object) -> dict:
        response = self.client.get(f'/api/project-sessions/{self.session.pk}/history/', query)
        self.assertEqual(response.status_code, 200)
        return response.json()

    def test_should_read_the_newest_turns_with_the_messages_they_answer(self) -> None:
        page = self.history(turns=2)

        self.assertEqual([run['message'] for run in page['runs']], ['turn 3', 'turn 4'])
        self.assertEqual([message['body'] for message in page['messages']], ['ask 3', 'ask 4'])
        self.assertEqual(datetime.fromisoformat(page['start']), at(5))

    def test_should_read_the_page_before_back_from_where_the_newer_one_starts(self) -> None:
        newest = self.history(turns=2)

        older = self.history(turns=2, upto=newest['start'])

        self.assertEqual([run['message'] for run in older['runs']], ['turn 1', 'turn 2'])
        self.assertEqual([message['body'] for message in older['messages']], ['ask 1', 'ask 2'])

    def test_should_say_the_oldest_page_reaches_the_start(self) -> None:
        newest = self.history(turns=3)

        oldest = self.history(turns=3, upto=newest['start'])

        self.assertEqual([run['message'] for run in oldest['runs']], ['turn 0', 'turn 1'])
        self.assertEqual([message['body'] for message in oldest['messages']], ['ask 0', 'ask 1'])
        self.assertIsNone(oldest['start'])

    def test_should_read_every_turn_on_one_page_when_they_fit(self) -> None:
        page = self.history()

        self.assertEqual(len(page['runs']), 5)
        self.assertEqual(len(page['messages']), 5)
        self.assertIsNone(page['start'])

    def test_should_refuse_a_page_of_no_turns(self) -> None:
        response = self.client.get(f'/api/project-sessions/{self.session.pk}/history/', {'turns': 0})

        self.assertEqual(response.status_code, 400)


class TaskHistoryTests(APITestCase):
    def setUp(self) -> None:
        self.user, self.project, self.task = seed_teammate_task()
        self.client.force_authenticate(user=self.user)
        self.chat = TaskChats.start(self.task, self.user)
        for n in range(3):
            message = TaskMessage.objects.create(task=self.task, chat=self.chat, author=self.user, body=f'ask {n}')
            run = TaskRun.objects.create(
                task=self.task, chat=self.chat, agent_slug=AgentSlug.YUSUF, message=f'turn {n}', state='succeeded',
            )
            TaskMessage.objects.filter(pk=message.pk).update(created_at=at(2 * n))
            TaskRun.objects.filter(pk=run.pk).update(created_at=at(2 * n + 1))

    def history(self, **query: object):
        return self.client.get(f'/api/tasks/{self.task.id}/history/', query)

    def test_should_read_the_newest_turns_of_the_ticket_with_its_chat_messages(self) -> None:
        page = self.history(turns=2).json()

        self.assertEqual([run['message'] for run in page['runs']], ['turn 1', 'turn 2'])
        self.assertEqual([message['body'] for message in page['messages']], ['ask 1', 'ask 2'])
        self.assertEqual(datetime.fromisoformat(page['start']), at(1))

    def test_should_show_another_member_where_each_turn_stands_and_none_of_what_was_said(self) -> None:
        member = seed_user('member@example.com')
        ProjectMembership.objects.create(project=self.project, user=member)
        self.client.force_authenticate(user=member)

        page = self.history().json()

        self.assertEqual(len(page['runs']), 3)
        self.assertEqual({run['message'] for run in page['runs']}, {''})
        self.assertEqual(page['messages'], [])
