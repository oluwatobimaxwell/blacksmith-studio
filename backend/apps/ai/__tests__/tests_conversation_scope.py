"""Behaviour for conversations that are about one piece of work.

Asking the EM about sprint 3 and asking her about sprint 4 are two
conversations. Nothing in the roster says so — same kind, same project,
same two participants — so what the thread is about has to be part of
the identity `get_or_create` matches on.

The half that bites is the other direction: an unscoped lookup has to
*exclude* the scoped threads. Without that, the plain DM with the EM
resolves to whichever sprint thread was found first, and every sprint
page in the project opens the same conversation as the DM list.
"""

from __future__ import annotations

from datetime import timedelta

from django.test import TestCase
from django.urls import reverse
from django.utils import timezone
from rest_framework.test import APIClient

from apps.ai.__tests__._stand_in_team import StandInTeam
from apps.projects.models import (
    Archetype,
    Project,
    SetupPath,
    Specialization,
)
from apps.sprints.models import Sprint, SprintStatus, Task, TaskStatus
from apps.users.models import CustomUser

from apps.ai.agent_slugs import AgentSlug
from apps.ai.models import Conversation, ConversationKind
from apps.ai.services.conversation_lookup_service import ConversationLookupService


class ConversationScopeWorld(StandInTeam, TestCase):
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
            project=self.project, number=1, code='ATL', name='S1',
            status=SprintStatus.PLANNED,
            start_date=today, end_date=today + timedelta(days=14),
        )
        self.other_sprint = Sprint.objects.create(
            project=self.project, number=2, code='ATL2', name='S2',
            status=SprintStatus.PLANNED,
            start_date=today, end_date=today + timedelta(days=14),
        )
        self.task = Task.objects.create(
            sprint=self.sprint, title='Wire the uploader',
            status=TaskStatus.TODO,
        )
        self.service = ConversationLookupService()

    def _ask(self, **scope) -> tuple[Conversation, bool]:
        return self.service.get_or_create(
            user=self.user,
            kind=ConversationKind.ONE_TO_ONE,
            agent_slugs=[AgentSlug.ADAEZE],
            project_id=str(self.project.id),
            **scope,
        )


class ScopedConversationTests(ConversationScopeWorld):
    def test_should_reuse_the_thread_for_the_same_sprint(self) -> None:
        first, created = self._ask(sprint_id=str(self.sprint.id))
        self.assertTrue(created)
        again, created_again = self._ask(sprint_id=str(self.sprint.id))
        self.assertFalse(created_again)
        self.assertEqual(first.id, again.id)

    def test_should_keep_two_sprints_apart(self) -> None:
        """The whole point: what was said about one sprint does not
        appear on another."""
        first, _ = self._ask(sprint_id=str(self.sprint.id))
        second, created = self._ask(sprint_id=str(self.other_sprint.id))
        self.assertTrue(created)
        self.assertNotEqual(first.id, second.id)

    def test_should_keep_a_task_apart_from_its_sprint(self) -> None:
        sprint_thread, _ = self._ask(sprint_id=str(self.sprint.id))
        task_thread, created = self._ask(task_id=str(self.task.id))
        self.assertTrue(created)
        self.assertNotEqual(sprint_thread.id, task_thread.id)

    def test_should_record_what_the_thread_is_about(self) -> None:
        thread, _ = self._ask(sprint_id=str(self.sprint.id))
        thread.refresh_from_db()
        self.assertEqual(thread.sprint_id, self.sprint.id)
        self.assertIsNone(thread.task_id)

    def test_should_name_the_thread_after_the_work(self) -> None:
        """Derived here rather than by each caller, so a thread reads
        the same wherever it was opened from."""
        thread, _ = self._ask(sprint_id=str(self.sprint.id))
        self.assertIn('ATL', thread.title)

    def test_should_keep_it_out_of_the_conversations_list(self) -> None:
        """These have their own surface. A project with a dozen sprints
        would otherwise bury the apprentice's real DMs under a dozen
        near-identical EM threads."""
        thread, _ = self._ask(sprint_id=str(self.sprint.id))
        thread.refresh_from_db()
        self.assertTrue(thread.hidden)


class UnscopedConversationTests(ConversationScopeWorld):
    """The direction that breaks quietly."""

    def test_should_not_hand_the_plain_dm_a_sprint_thread(self) -> None:
        sprint_thread, _ = self._ask(sprint_id=str(self.sprint.id))
        plain, created = self._ask()
        self.assertTrue(created)
        self.assertNotEqual(plain.id, sprint_thread.id)
        self.assertIsNone(plain.sprint_id)

    def test_should_not_hand_a_sprint_the_plain_dm(self) -> None:
        plain, _ = self._ask()
        scoped, created = self._ask(sprint_id=str(self.sprint.id))
        self.assertTrue(created)
        self.assertNotEqual(plain.id, scoped.id)

    def test_should_still_reuse_the_plain_dm(self) -> None:
        """Scoping must not break the ordinary case it was added
        beside."""
        first, _ = self._ask()
        again, created = self._ask()
        self.assertFalse(created)
        self.assertEqual(first.id, again.id)

    def test_should_leave_the_plain_dm_visible(self) -> None:
        plain, _ = self._ask()
        plain.refresh_from_db()
        self.assertFalse(plain.hidden)


class ScopeResolutionTests(ConversationScopeWorld):
    def test_should_ignore_a_sprint_from_another_project(self) -> None:
        """A thread filed against another project's sprint would be a
        conversation its participants cannot reach."""
        stranger = CustomUser.objects.create_user(
            email='far@example.com', password='x', first_name='Far',
        )
        elsewhere = Project.objects.create(
            user=stranger, name='Elsewhere',
            archetype=Archetype.STARTUP_SENIOR,
            specialization=Specialization.FULLSTACK,
            setup_path=SetupPath.NEW,
        )
        today = timezone.now().date()
        foreign = Sprint.objects.create(
            project=elsewhere, number=1, code='ELS', name='S1',
            status=SprintStatus.PLANNED,
            start_date=today, end_date=today + timedelta(days=14),
        )
        thread, _ = self._ask(sprint_id=str(foreign.id))
        thread.refresh_from_db()
        self.assertIsNone(thread.sprint_id)

    def test_should_survive_an_id_that_is_not_an_id(self) -> None:
        thread, _ = self._ask(sprint_id='the-first-one')
        thread.refresh_from_db()
        self.assertIsNone(thread.sprint_id)


class ScopedConversationEndpointTests(ConversationScopeWorld):
    def setUp(self) -> None:
        super().setUp()
        self.client = APIClient()
        self.client.force_authenticate(user=self.user)
        self.url = reverse('conversation-get-or-create')

    def _post(self, **extra):
        return self.client.post(
            self.url,
            {
                'kind': ConversationKind.ONE_TO_ONE,
                'agent_slugs': [AgentSlug.ADAEZE],
                'project_id': str(self.project.id),
                **extra,
            },
            format='json',
        )

    def test_should_create_a_sprint_thread_over_http(self) -> None:
        response = self._post(sprint_id=str(self.sprint.id))
        self.assertEqual(response.status_code, 201)
        self.assertTrue(
            Conversation.objects.filter(
                pk=response.data['id'], sprint=self.sprint,
            ).exists(),
        )

    def test_should_return_the_same_thread_next_time(self) -> None:
        first = self._post(sprint_id=str(self.sprint.id))
        second = self._post(sprint_id=str(self.sprint.id))
        self.assertEqual(second.status_code, 200)
        self.assertEqual(first.data['id'], second.data['id'])

    def test_should_refuse_a_thread_about_two_things(self) -> None:
        response = self._post(
            sprint_id=str(self.sprint.id), task_id=str(self.task.id),
        )
        self.assertEqual(response.status_code, 400)
