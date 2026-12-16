"""Who a ticket says wrote it.

Most tickets here are written by an agent acting for somebody: the
planner drafts a sprint's worth in one pass, and the actor it is
handed carries the apprentice it is working for so the audit trail
knows whose project it was. Recording only that person had every one
of those tickets signed "Written by <the apprentice>" — work they had
not done, on a page they were reading to find out what to do.
"""

from __future__ import annotations

from django.test import TestCase

from apps.sprints.serializers import TaskSerializer
from apps.sprints.services import TaskService
from apps.sprints.services.tasks.task_service import TaskDraftSpec

from apps.sprints.services.__tests__._factories import actor_for, seed_project, seed_sprint, seed_user


class TaskAuthorshipTests(TestCase):
    def setUp(self) -> None:
        self.user = seed_user()
        self.project = seed_project(self.user)
        self.sprint = seed_sprint(self.project, code='APX')
        self.service = TaskService()

    def _draft(self, *, agent_slug: str = ''):
        return self.service.bulk_create_drafts(
            actor=actor_for(self.user, agent_slug=agent_slug),
            sprint=self.sprint,
            specs=[TaskDraftSpec(title='Land header')],
        )[0]

    def test_should_record_the_agent_that_drafted_it(self) -> None:
        task = self._draft(agent_slug='lars')

        self.assertEqual(task.created_by_agent_slug, 'lars')
        self.assertEqual(task.created_by.kind, 'agent')

    def test_should_keep_whose_project_it_was(self) -> None:
        # The person stays on the row. An agent's work is done for
        # somebody, and the audit trail is the reason that is stored.
        task = self._draft(agent_slug='lars')

        self.assertEqual(task.created_by_user_id, self.user.id)

    def test_should_record_a_person_who_wrote_it_themselves(self) -> None:
        task = self._draft()

        self.assertEqual(task.created_by_agent_slug, '')
        self.assertEqual(task.created_by.kind, 'user')

    def test_should_sign_the_brief_with_the_agent(self) -> None:
        # What the byline at the foot of the ticket reads.
        task = self._draft(agent_slug='lars')

        created_by = TaskSerializer(task).data['created_by']

        self.assertEqual(created_by['kind'], 'agent')
        self.assertNotEqual(created_by['id'], str(self.user.id))

    def test_should_record_the_agent_on_a_single_ticket_too(self) -> None:
        # The other way a ticket is written: one at a time, from a
        # tool call rather than a planning pass.
        task = self.service.create_task(
            actor=actor_for(self.user, agent_slug='lars'),
            sprint=self.sprint,
            title='Fix the header',
        )

        self.assertEqual(task.created_by.kind, 'agent')
