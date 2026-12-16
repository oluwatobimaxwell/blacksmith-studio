"""Behaviour for the block that says which work a thread is about.

A conversation opened from a sprint page is scoped to that sprint. The
row said so and the agent did not, so an apprentice asking "what should
I pick up next?" in the sprint panel was talking to an EM who had no
idea which sprint they meant.

Two properties matter. The block has to carry the *id*, or the agent
searches for the sprint it is already looking at before it can call a
tool on it. And it has to stay silent everywhere else, or every DM in
the product starts with a paragraph about nothing.
"""

from __future__ import annotations

from datetime import timedelta

from django.test import TestCase
from django.utils import timezone

from apps.projects.models import (
    Archetype,
    Project,
    SetupPath,
    Specialization,
)
from apps.sprints.models import Sprint, SprintStatus, Task, TaskStatus
from apps.users.models import CustomUser

from apps.ai.models import Conversation, ConversationKind
from apps.ai.framework.context import AgentContext
from apps.ai.framework.prompt_sections import WorkSubjectSection


class WorkSubjectSectionTests(TestCase):
    def setUp(self) -> None:
        self.user = CustomUser.objects.create_user(
            email='ada@example.com', password='x', first_name='Ada',
        )
        self.project = Project.objects.create(
            user=self.user, name='Atlas',
            archetype=Archetype.STARTUP_SENIOR,
            specialization=Specialization.FULLSTACK,
            setup_path=SetupPath.NEW,
        )
        today = timezone.now().date()
        self.sprint = Sprint.objects.create(
            project=self.project, number=1, code='UPL',
            name='Direct proof uploads',
            goal='Stop passing bytes through Django.',
            status=SprintStatus.ACTIVE,
            start_date=today, end_date=today + timedelta(days=14),
        )
        self.task = Task.objects.create(
            sprint=self.sprint, title='Wire the uploader',
            description='Mint a signed URL, cap it at 10MB.',
            status=TaskStatus.TODO,
        )
        self.section = WorkSubjectSection()

    def _render(self, **scope) -> str:
        convo = Conversation.objects.create(
            kind=ConversationKind.ONE_TO_ONE, project=self.project, **scope,
        )
        return self.section.render(
            AgentContext(
                user=self.user, project=self.project, conversation=convo,
            ),
        )

    def test_should_name_the_sprint_the_thread_is_about(self) -> None:
        block = self._render(sprint=self.sprint)
        self.assertIn('UPL', block)
        self.assertIn('Direct proof uploads', block)

    def test_should_carry_the_sprint_id_for_the_tools(self) -> None:
        """Without it the agent searches for the sprint it is already
        looking at, and a wrong guess is a tool call against someone
        else's work."""
        self.assertIn(str(self.sprint.id), self._render(sprint=self.sprint))

    def test_should_say_where_the_sprint_stands(self) -> None:
        block = self._render(sprint=self.sprint)
        self.assertIn('active', block)
        self.assertIn('1 total', block)

    def test_should_quote_the_goal(self) -> None:
        self.assertIn(
            'Stop passing bytes', self._render(sprint=self.sprint),
        )

    def test_should_name_the_task_the_thread_is_about(self) -> None:
        block = self._render(task=self.task)
        self.assertIn('Wire the uploader', block)
        self.assertIn(str(self.task.id), block)

    def test_should_place_a_task_in_its_sprint(self) -> None:
        """"What sprint is this in" is the first thing anyone asks
        about a ticket."""
        block = self._render(task=self.task)
        self.assertIn('UPL', block)
        self.assertIn(str(self.sprint.id), block)

    def test_should_quote_the_ticket(self) -> None:
        self.assertIn('signed URL', self._render(task=self.task))

    def test_should_say_nothing_on_an_ordinary_dm(self) -> None:
        """Otherwise every conversation in the product opens with a
        paragraph about nothing."""
        self.assertEqual(self._render(), '')

    def test_should_say_nothing_without_a_conversation(self) -> None:
        """A voice call has no conversation row at all."""
        block = self.section.render(
            AgentContext(user=self.user, project=self.project),
        )
        self.assertEqual(block, '')

    def test_should_prefer_the_task_when_a_thread_has_both(self) -> None:
        """The API refuses both, but the column pair allows it — the
        narrower subject is the one the reader is looking at."""
        block = self._render(sprint=self.sprint, task=self.task)
        self.assertIn('Wire the uploader', block)
        self.assertIn(str(self.task.id), block)
