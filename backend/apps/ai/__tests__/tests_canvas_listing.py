"""The side panels' listings of drawn views.

Two ways to ask: every view an agent drew for me (the DM panel, next to
shared files) and every view drawn in one thread (the channel panel).
Cards only, newest first, and nothing for a thread the caller is not
in.
"""

from __future__ import annotations

from django.test import TestCase
from django.urls import reverse
from rest_framework.test import APIClient

from apps.ai.__tests__._stand_in_team import StandInTeam
from apps.projects.models import Archetype, Project, SetupPath, Specialization
from apps.users.models import CustomUser

from apps.ai.agent_slugs import AgentSlug
from apps.ai.framework.runner import MessagePersister
from apps.ai.models import (
    AgentRun,
    Conversation,
    ConversationKind,
    ConversationParticipant,
    Message,
    MessageCanvas,
    MessageRole,
)

HTML = (
    '<!DOCTYPE html><html><body><svg viewBox="0 0 200 80">'
    '<rect width="60" height="30"/></svg></body></html>'
)


def _project(user: CustomUser, name: str) -> Project:
    return Project.objects.create(
        user=user, name=name,
        archetype=Archetype.STARTUP_SENIOR,
        specialization=Specialization.FULLSTACK,
        setup_path=SetupPath.NEW,
    )


class CanvasListingWorld(StandInTeam, TestCase):
    """Ada talks to Maya in a DM and sits in a channel with Lars. Bob is
    in neither."""

    def setUp(self) -> None:
        self.ada = CustomUser.objects.create_user(
            email='ada@example.com', password='x', first_name='Ada',
        )
        self.bob = CustomUser.objects.create_user(
            email='bob@example.com', password='x', first_name='Bob',
        )
        self.project = _project(self.ada, 'Atlas')
        self.dm = self._thread(ConversationKind.ONE_TO_ONE, self.project)
        self.channel = self._thread(ConversationKind.CHANNEL, self.project)

    def _thread(self, kind: str, project: Project) -> Conversation:
        convo = Conversation.objects.create(kind=kind, project=project)
        ConversationParticipant.objects.create(conversation=convo, user=self.ada)
        return convo

    def _draw(
        self, convo: Conversation, agent_slug: str, title: str,
    ) -> MessageCanvas:
        """One view, on its own turn: the reader asks, the agent draws."""
        Message.objects.create(
            conversation=convo, role=MessageRole.USER, sender_user=self.ada,
            content_blocks=[{'type': 'text', 'text': f'Draw {title}'}],
        )
        run, _ = AgentRun.objects.get_or_create(
            conversation=convo, agent_slug=agent_slug,
        )
        message = MessagePersister(convo, run, self.ada).append_assistant(
            [{
                'type': 'tool_use', 'id': f'toolu_{title}',
                'name': 'render_canvas',
                'input': {'title': title, 'summary': '', 'html': HTML},
            }],
            stop_reason='tool_use', input_tokens=0, output_tokens=0,
        )
        return MessageCanvas.objects.get(message=message)

    def _client(self, user: CustomUser | None) -> APIClient:
        client = APIClient()
        if user is not None:
            client.force_authenticate(user=user)
        return client


class AgentCanvasesTests(CanvasListingWorld):
    def _get(self, user, **query):
        return self._client(user).get(
            reverse('agent-canvases', args=[AgentSlug.MAYA]), query,
        )

    def test_should_list_what_this_agent_drew_for_me_newest_first(self) -> None:
        self._draw(self.dm, AgentSlug.MAYA, 'Topology')
        self._draw(self.dm, AgentSlug.MAYA, 'Dashboard')

        response = self._get(self.ada)

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data['count'], 2)
        titles = [row['title'] for row in response.data['results']]
        self.assertEqual(titles, ['Dashboard', 'Topology'])

    def test_should_send_cards_not_documents(self) -> None:
        self._draw(self.dm, AgentSlug.MAYA, 'Topology')

        row = self._get(self.ada).data['results'][0]

        self.assertNotIn('html', row)
        for key in ('id', 'title', 'summary', 'design_width', 'created_at'):
            self.assertIn(key, row)

    def test_should_leave_out_what_another_agent_drew(self) -> None:
        self._draw(self.dm, AgentSlug.LARS, 'Lars view')
        self._draw(self.dm, AgentSlug.MAYA, 'Maya view')

        titles = [row['title'] for row in self._get(self.ada).data['results']]

        self.assertEqual(titles, ['Maya view'])

    def test_should_leave_out_the_channel(self) -> None:
        """The DM panel is about this agent and me; the room is the
        room's listing."""
        self._draw(self.channel, AgentSlug.MAYA, 'Room view')

        self.assertEqual(self._get(self.ada).data['count'], 0)

    def test_should_scope_to_a_project_when_asked(self) -> None:
        other = _project(self.ada, 'Borealis')
        other_dm = self._thread(ConversationKind.ONE_TO_ONE, other)
        self._draw(self.dm, AgentSlug.MAYA, 'Atlas view')
        self._draw(other_dm, AgentSlug.MAYA, 'Borealis view')

        titles = [
            row['title']
            for row in self._get(self.ada, project_id=str(other.id)).data['results']
        ]

        self.assertEqual(titles, ['Borealis view'])

    def test_should_page(self) -> None:
        self._draw(self.dm, AgentSlug.MAYA, 'One')
        self._draw(self.dm, AgentSlug.MAYA, 'Two')

        response = self._get(self.ada, limit=1)

        self.assertEqual(response.data['count'], 2)
        self.assertEqual(len(response.data['results']), 1)
        self.assertIsNotNone(response.data['next'])

    def test_should_show_a_stranger_nothing(self) -> None:
        self._draw(self.dm, AgentSlug.MAYA, 'Topology')

        self.assertEqual(self._get(self.bob).data['count'], 0)

    def test_should_require_a_signed_in_reader(self) -> None:
        self.assertIn(self._get(None).status_code, (401, 403))


class ConversationCanvasesTests(CanvasListingWorld):
    def _get(self, user, convo: Conversation, **query):
        return self._client(user).get(
            reverse('conversation-canvases', args=[convo.id]), query,
        )

    def test_should_list_every_view_drawn_in_the_room_newest_first(self) -> None:
        self._draw(self.channel, AgentSlug.MAYA, 'Topology')
        self._draw(self.channel, AgentSlug.LARS, 'Flow')

        response = self._get(self.ada, self.channel)

        self.assertEqual(response.status_code, 200)
        titles = [row['title'] for row in response.data['results']]
        self.assertEqual(titles, ['Flow', 'Topology'])

    def test_should_keep_each_thread_to_itself(self) -> None:
        self._draw(self.dm, AgentSlug.MAYA, 'DM view')

        self.assertEqual(self._get(self.ada, self.channel).data['count'], 0)

    def test_should_send_cards_not_documents(self) -> None:
        self._draw(self.channel, AgentSlug.MAYA, 'Topology')

        self.assertNotIn('html', self._get(self.ada, self.channel).data['results'][0])

    def test_should_not_exist_for_someone_outside_the_thread(self) -> None:
        """Whether the thread exists is itself not theirs to learn."""
        self._draw(self.channel, AgentSlug.MAYA, 'Topology')

        self.assertEqual(self._get(self.bob, self.channel).status_code, 404)
