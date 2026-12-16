"""`GET /ai/conversations/recent/`: the threads the caller was last talking in."""

from __future__ import annotations

from datetime import timedelta

from django.utils import timezone
from rest_framework.test import APITestCase

from apps.ai.models import Conversation, ConversationKind, ConversationParticipant, ConversationStatus
from apps.projects.models import Archetype, Project, SetupPath, Specialization
from apps.users.models import CustomUser


def _user(email: str) -> CustomUser:
    return CustomUser.objects.create_user(email=email, password='x', first_name='U')


def _project(user: CustomUser) -> Project:
    return Project.objects.create(
        user=user, name='P', archetype=Archetype.STARTUP_SENIOR,
        specialization=Specialization.FULLSTACK, setup_path=SetupPath.NEW,
    )


class RecentConversationsTests(APITestCase):
    def setUp(self) -> None:
        self.me = _user('me@example.com')
        self.project = _project(self.me)
        self.client.force_authenticate(user=self.me)

    def _thread(self, kind: str, *, minutes_ago: int | None, status: str = ConversationStatus.OPEN, user=None, project=None):
        convo = Conversation.objects.create(
            kind=kind,
            title='t',
            project=project or self.project,
            status=status,
            last_message_at=None if minutes_ago is None else timezone.now() - timedelta(minutes=minutes_ago),
        )
        ConversationParticipant.objects.create(conversation=convo, user=user or self.me)
        return convo

    def _ids(self, query: str = '') -> list[str]:
        response = self.client.get(f'/api/ai/conversations/recent/?project_id={self.project.id}{query}')
        self.assertEqual(response.status_code, 200, response.data)
        return [row['id'] for row in response.json()['results']]

    def test_should_list_dms_and_channels_most_recent_first(self) -> None:
        older = self._thread(ConversationKind.CHANNEL, minutes_ago=30)
        newer = self._thread(ConversationKind.ONE_TO_ONE, minutes_ago=1)

        self.assertEqual(self._ids(), [str(newer.id), str(older.id)])

    def test_should_leave_out_quiet_archived_and_other_kinds_of_thread(self) -> None:
        self._thread(ConversationKind.CHANNEL, minutes_ago=None)
        self._thread(ConversationKind.CHANNEL, minutes_ago=5, status=ConversationStatus.CLOSED)
        self._thread(ConversationKind.TASK_CONTEXT, minutes_ago=5)

        self.assertEqual(self._ids(), [])

    def test_should_leave_out_threads_i_am_not_in_and_other_projects(self) -> None:
        self._thread(ConversationKind.CHANNEL, minutes_ago=5, user=_user('other@example.com'))
        self._thread(ConversationKind.CHANNEL, minutes_ago=5, project=_project(self.me))

        self.assertEqual(self._ids(), [])

    def test_should_come_a_page_at_a_time(self) -> None:
        for minutes in range(3):
            self._thread(ConversationKind.CHANNEL, minutes_ago=minutes + 1)

        response = self.client.get(f'/api/ai/conversations/recent/?project_id={self.project.id}&page_size=2')

        self.assertEqual((response.json()['count'], len(response.json()['results'])), (3, 2))

    def test_should_ask_which_project_and_refuse_one_i_am_not_on(self) -> None:
        self.assertEqual(self.client.get('/api/ai/conversations/recent/').status_code, 400)
        theirs = _project(_user('them@example.com'))
        self.assertEqual(
            self.client.get(f'/api/ai/conversations/recent/?project_id={theirs.id}').status_code, 404,
        )
