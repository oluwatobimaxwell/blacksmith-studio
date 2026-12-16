"""What search must never return.

A federated search reaches thirteen sources, and a fence is only as
good as its leakiest one. These tests do not ask whether a source
finds the right rows — they ask whether anything it finds belongs to
somebody else, and whether the caller could actually open it.
"""

from __future__ import annotations

from django.test import TestCase

from apps.ai.models import Conversation, ConversationKind, ConversationParticipant
from apps.projects.models import DocumentKind, ProjectDocument, ProjectNote
from apps.search.services import ProjectSearchService

from apps.search.__tests__._seed import seed_project


def _bare_task_hit(source, obj, ctx):
    """A task hit that forgot its sprint — what a future source
    regression would look like."""
    from apps.search.services.search_hit import SearchHit

    return SearchHit(
        id=str(obj.pk), kind='task', title=obj.title,
        trail=source.project_trail(ctx.project),
    )


class SearchAccessTests(TestCase):
    def setUp(self) -> None:
        self.user, self.project, self.rows = seed_project('mine@example.com')
        self.other_user, self.other, self.other_rows = seed_project(
            'theirs@example.com',
        )
        self.service = ProjectSearchService()

    def search(self, query: str = 'token'):
        return self.service.search(
            user=self.user, project=self.project, query=query, limit=60,
        )

    def test_should_never_return_another_projects_rows(self) -> None:
        ProjectDocument.objects.create(
            project=self.other, kind=DocumentKind.REQUIREMENTS,
            title='Their token secrets', body='token token token',
            created_by_agent_slug='adaeze',
        )
        ProjectNote.objects.create(project=self.other, body='token note')

        titles = [hit.title for hit in self.search().hits]

        self.assertNotIn('Their token secrets', titles)
        self.assertNotIn('token note', titles)

    def test_should_stamp_every_project_hit_with_the_searched_project(self) -> None:
        for hit in self.search().hits:
            project_id = hit.trail.project_id
            if project_id:
                self.assertEqual(project_id, str(self.project.id))

    def test_should_give_every_hit_a_workspace_so_its_link_resolves(self) -> None:
        # A blank workspace id builds `//projects/…`, which is a 404
        # dressed up as a result.
        for hit in self.search().hits:
            if hit.trail.project_id:
                self.assertTrue(hit.trail.workspace_id, hit.kind)

    def test_should_not_return_a_channel_the_caller_is_not_in(self) -> None:
        private = Conversation.objects.create(
            project=self.project, kind=ConversationKind.ONE_TO_ONE,
            title='token-private',
        )
        ConversationParticipant.objects.create(
            conversation=private, user=self.other_user,
        )

        titles = [hit.title for hit in self.search().hits]

        self.assertNotIn('#token-private', titles)

    def test_should_give_a_task_the_sprint_its_link_needs(self) -> None:
        hits = [h for h in self.search('refresh').hits if h.kind == 'task']

        self.assertTrue(hits)
        for hit in hits:
            self.assertTrue(hit.trail.parent_id, 'a task without its sprint')

    def test_should_drop_a_row_the_client_could_not_link_to(self) -> None:
        from unittest.mock import patch

        from apps.search.services.sources import TaskSource

        with patch.object(TaskSource, 'to_hit', new=_bare_task_hit):
            kinds = {h.kind for h in self.search('refresh').hits}

        # A task without its sprint builds `/sprints//tasks/<id>`, so it
        # is dropped rather than offered.
        self.assertNotIn('task', kinds)

    def test_should_not_return_a_conversation_with_no_page_to_open(self) -> None:
        # `Conversation` backs eight kinds; only CHANNEL has a
        # `/conversations/<id>` page. A DM surfaced as a channel is a
        # result whose link 404s.
        for kind, title in (
            (ConversationKind.ONE_TO_ONE, 'token dm'),
            (ConversationKind.TASK_CONTEXT, 'token task thread'),
            (ConversationKind.KICKOFF, 'token kickoff'),
        ):
            convo = Conversation.objects.create(
                project=self.project, kind=kind, title=title,
            )
            ConversationParticipant.objects.create(
                conversation=convo, user=self.user,
            )

        kinds = {h.kind for h in self.search('token').hits}
        titles = [h.title for h in self.search('token').hits]

        for unreachable in ('#token dm', '#token task thread', '#token kickoff'):
            self.assertNotIn(unreachable, titles)
        self.assertNotIn('channel', kinds - {'channel'})

    def test_should_not_return_a_message_from_an_unreachable_thread(self) -> None:
        from apps.ai.models import Message, MessageRole

        dm = Conversation.objects.create(
            project=self.project, kind=ConversationKind.ONE_TO_ONE, title='',
        )
        ConversationParticipant.objects.create(conversation=dm, user=self.user)
        Message.objects.create(
            conversation=dm, role=MessageRole.USER,
            content_blocks=[{'type': 'text', 'text': 'a secret token'}],
            sender_user=self.user,
        )

        hits = [h for h in self.search('token').hits if h.kind == 'message']

        # A message links to its conversation, so it can only be
        # offered where that conversation has a page.
        self.assertEqual(hits, [])

    def test_should_give_a_message_the_channel_its_link_needs(self) -> None:
        from apps.ai.models import Message, MessageRole

        channel = self.rows['channel']
        ConversationParticipant.objects.create(
            conversation=channel, user=self.user,
        )
        Message.objects.create(
            conversation=channel, role=MessageRole.USER,
            content_blocks=[{'type': 'text', 'text': 'the token expired'}],
            sender_user=self.user,
        )

        hits = [h for h in self.search('token').hits if h.kind == 'message']

        self.assertTrue(hits)
        for hit in hits:
            self.assertEqual(hit.trail.parent_id, str(channel.id))
