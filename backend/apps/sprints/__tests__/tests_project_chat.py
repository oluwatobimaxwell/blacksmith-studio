"""The team app's plain chat beside a project's pages: the page each message is sent from, the studio it offers, and
the studio chat started from it reading it."""

from __future__ import annotations

from django.test import TestCase
from rest_framework.test import APITestCase

from apps.ai.agent_slugs import AgentSlug
from apps.ai.agent_registry import agent_registry
from apps.ai.framework.channel import Channel
from apps.ai.framework.context import AgentContext
from apps.ai.models import ConversationKind, Message, MessageRole
from apps.ai.serializers import SendMessageInputSerializer
from apps.ai.services.agent_service import AgentService
from apps.ai.services.message_view import MessageView
from apps.previews.__tests__._factories import seed_starter_project, seed_user
from apps.projects.models import ProjectMembership

from apps.sprints.models import ProjectSession
from apps.sprints.services.__tests__._factories import seed_sprint
from apps.sprints.services.chats.origin_chat import OriginChat
from apps.sprints.services.task_work.session_prompt import SessionPrompt
from apps.sprints.utils.enums import ProjectSessionKind


def start_chat(project, user=None):
    return AgentService().start_conversation(
        user=user or project.user, kind=ConversationKind.PROJECT_CHAT, agent_slugs=[AgentSlug.AGENT], project_id=str(project.pk),
    )


class ProjectChatPageTests(TestCase):
    def setUp(self) -> None:
        self.project = seed_starter_project()
        self.chat = start_chat(self.project)

    def test_should_take_the_page_a_message_is_sent_from_and_refuse_a_page_no_kind_covers(self) -> None:
        sent = SendMessageInputSerializer(data={'content': 'Hi', 'view': '{"kind": "backlog"}'})
        unknown = SendMessageInputSerializer(data={'content': 'Hi', 'view': '{"kind": "nowhere"}'})

        self.assertTrue(sent.is_valid(), sent.errors)
        self.assertEqual(sent.validated_data['view'], {'kind': 'backlog'})
        self.assertFalse(unknown.is_valid())

    def test_should_keep_the_page_on_the_message_and_tell_the_agent_before_it(self) -> None:
        message = Message.objects.create(
            conversation=self.chat, role=MessageRole.USER, content_blocks=[{'type': 'text', 'text': 'What next?'}],
        )
        MessageView({'kind': 'backlog'}).keep(message)
        message.refresh_from_db()

        [block] = MessageView.spoken(message, message.content_blocks)
        self.assertIn('the backlog', block['text'])
        self.assertTrue(block['text'].endswith('What next?'))

    def test_should_say_nothing_more_of_a_message_sent_from_no_page(self) -> None:
        message = Message.objects.create(
            conversation=self.chat, role=MessageRole.USER, content_blocks=[{'type': 'text', 'text': 'What next?'}],
        )

        MessageView({}).keep(message)
        message.refresh_from_db()

        self.assertEqual(message.view, {})
        self.assertEqual(MessageView.spoken(message, message.content_blocks), message.content_blocks)

    def test_should_start_a_plain_chat_with_the_studios_own_agent(self) -> None:
        agents = self.chat.participants.exclude(agent_slug='').values_list('agent_slug', flat=True)

        self.assertEqual(list(agents), [AgentSlug.AGENT])

    def test_should_name_a_plain_chat_from_its_first_message_and_keep_that_name(self) -> None:
        for text in ('Why is the refund button greyed out?\nIt was fine yesterday.', 'And the receipts?'):
            message = Message.objects.create(
                conversation=self.chat, role=MessageRole.USER, content_blocks=[{'type': 'text', 'text': text}],
            )
            MessageView({}).keep(message)
        self.chat.refresh_from_db()

        self.assertEqual(self.chat.title, 'Why is the refund button greyed out?')


class ProjectChatToolsTests(TestCase):
    def names(self, slug: str, kind: str) -> set[str]:
        agent = agent_registry.get(slug)()
        return {each.name for each in agent.tool_classes_for(Channel.CHAT, conversation_kind=kind, can_direct=True)}

    def test_should_offer_the_studio_in_a_plain_chat_rather_than_hand_work_over(self) -> None:
        names = self.names(AgentSlug.AGENT, ConversationKind.PROJECT_CHAT)

        self.assertIn('offer_studio', names)
        self.assertNotIn('start_code_session', names)

    def test_should_write_the_sprint_its_tasks_and_docs_in_the_plain_chat(self) -> None:
        writing = {'update_sprint', 'add_task', 'update_task', 'remove_task', 'write_document', 'update_document'}

        self.assertTrue(writing <= self.names(AgentSlug.AGENT, ConversationKind.PROJECT_CHAT))

class ProjectChatPromptTests(TestCase):
    def setUp(self) -> None:
        self.project = seed_starter_project()
        self.sprint = seed_sprint(self.project)
        self.chat = start_chat(self.project)

    def prompt(self, view: dict) -> str:
        Message.objects.create(
            conversation=self.chat, role=MessageRole.USER, sender_user=self.project.user, view=view,
            content_blocks=[{'type': 'text', 'text': 'Write it.'}],
        )
        ctx = AgentContext(user=self.project.user, project=self.project, conversation=self.chat, agent_slug=AgentSlug.AGENT)
        return agent_registry.get(AgentSlug.AGENT).chat_prompt_builder_class().build(ctx)

    def test_should_say_how_to_write_the_task_open_in_its_editor(self) -> None:
        prompt = self.prompt({'kind': 'task_writing', 'sprint': str(self.sprint.pk)})

        self.assertIn('Then write the task with `update_task`', prompt)
        self.assertIn('This is a new task, not saved yet.', prompt)

    def test_should_say_nothing_of_writing_once_the_person_has_left_the_editor(self) -> None:
        self.prompt({'kind': 'task_writing', 'sprint': str(self.sprint.pk)})

        self.assertNotIn('Then write the task with `update_task`', self.prompt({'kind': 'backlog'}))


class StudioFromPlainChatTests(APITestCase):
    def setUp(self) -> None:
        self.project = seed_starter_project()
        self.client.force_authenticate(self.project.user)
        self.chat = start_chat(self.project)

    def start(self, origin) -> object:
        return self.client.post(
            '/api/project-sessions/',
            {'project': str(self.project.pk), 'kind': ProjectSessionKind.AGENT, 'origin_conversation': str(origin.pk)},
            format='json',
        )

    def test_should_start_a_studio_chat_that_remembers_the_plain_chat_it_came_from(self) -> None:
        response = self.start(self.chat)

        self.assertEqual(response.status_code, 201, response.content)
        self.assertEqual(response.json()['origin_conversation'], {'id': str(self.chat.pk), 'title': self.chat.title})
        self.assertEqual(ProjectSession.objects.get(pk=response.json()['id']).origin_conversation, self.chat)

    def test_should_refuse_someone_elses_plain_chat(self) -> None:
        other = seed_user()
        ProjectMembership.objects.create(project=self.project, user=other)
        theirs = start_chat(self.project, other)

        self.assertEqual(self.start(theirs).status_code, 400)

    def test_should_read_the_plain_chat_to_the_studio_on_its_first_turn(self) -> None:
        Message.objects.create(
            conversation=self.chat, role=MessageRole.USER, sender_user=self.project.user,
            content_blocks=[{'type': 'text', 'text': 'The refund button does nothing.'}],
        )
        session = ProjectSession.objects.get(pk=self.start(self.chat).json()['id'])

        origin = OriginChat.transcript(session)
        prompt = SessionPrompt.build(kind=session.kind, project=self.project, messages=['Fix it.'], origin=origin)

        self.assertIn('The refund button does nothing.', origin)
        self.assertIn('## The chat this one came from', prompt)
        self.assertIn('The refund button does nothing.', prompt)

    def test_should_say_nothing_of_an_origin_for_a_chat_started_in_the_studio(self) -> None:
        session = ProjectSession.objects.create(project=self.project, user=self.project.user, agent_slug=AgentSlug.MAYA)

        self.assertEqual(OriginChat.transcript(session), '')
