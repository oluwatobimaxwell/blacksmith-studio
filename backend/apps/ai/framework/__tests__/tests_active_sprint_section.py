"""Behaviour for the block that puts the running sprint in the prompt.

It exists so "what should I work on next?" is answered in one model
call instead of two rounds of sprint tools first. So it has to carry
what those tools were called for (the open tickets, who holds each,
their ids) and stay silent where there is no running sprint.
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
from apps.ai.framework.prompt_sections import ActiveSprintSection
from apps.ai.framework.runner.history_serializer import PersonaLabel


class ActiveSprintSectionTests(TestCase):
    def setUp(self) -> None:
        self.user = CustomUser.objects.create_user(
            email='ada@example.com', password='x', first_name='Ada',
        )
        self.teammate = CustomUser.objects.create_user(
            email='bo@example.com', password='x', first_name='Bo',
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
        self.mine = Task.objects.create(
            sprint=self.sprint, title='Wire the uploader',
            status=TaskStatus.IN_PROGRESS, assignee_user=self.user,
        )
        self.theirs = Task.objects.create(
            sprint=self.sprint, title='Cap the file size',
            status=TaskStatus.TODO, assignee_user=self.teammate,
        )
        self.finished = Task.objects.create(
            sprint=self.sprint, title='Pick a bucket',
            status=TaskStatus.DONE, assignee_user=self.user,
        )

    def _render(self, kind: str = ConversationKind.ONE_TO_ONE) -> str:
        convo = Conversation.objects.create(kind=kind, project=self.project)
        return ActiveSprintSection().render(
            AgentContext(user=self.user, project=self.project, conversation=convo),
        )

    def test_should_name_the_sprint_with_its_id(self) -> None:
        block = self._render()
        self.assertIn('Direct proof uploads', block)
        self.assertIn(str(self.sprint.id), block)
        self.assertIn('Stop passing bytes', block)

    def test_should_list_open_tickets_with_their_ids(self) -> None:
        block = self._render()
        self.assertIn('"Wire the uploader": in progress', block)
        self.assertIn(str(self.theirs.id), block)

    def test_should_leave_finished_tickets_as_a_count(self) -> None:
        block = self._render()
        self.assertNotIn('Pick a bucket', block)
        self.assertIn('1 done', block)

    def test_should_say_who_holds_each_ticket(self) -> None:
        block = self._render()
        self.assertIn(
            '"Wire the uploader": in progress, assigned to the person you are talking to', block,
        )
        self.assertIn('"Cap the file size": to do, assigned to Bo', block)

    def test_should_name_an_agent_holding_a_ticket(self) -> None:
        Task.objects.create(
            sprint=self.sprint, title='Write the runbook',
            status=TaskStatus.TODO, assignee_agent_slug='maya',
        )
        self.assertIn(
            f'"Write the runbook": to do, assigned to {PersonaLabel.for_slug("maya")}',
            self._render(),
        )

    def test_should_stay_silent_without_a_running_sprint(self) -> None:
        self.sprint.status = SprintStatus.PLANNED
        self.sprint.save(update_fields=['status'])
        self.assertEqual(self._render(), '')
