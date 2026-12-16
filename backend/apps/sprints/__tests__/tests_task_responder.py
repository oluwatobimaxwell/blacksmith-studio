"""Who the ticket says to talk to.

The task page opens a thread from this slug. It is served rather than
derived on the client because `TicketAgents` owns the domain →
role map and exists precisely so the surfaces asking "who owns this
work" cannot each keep their own copy — a second copy in TypeScript
would be that copy.

The property that matters is that it always names somebody. A ticket
with no domain, or one written in a lens nobody specialises in, still
has an apprentice sitting in front of it who needs a name on the
button.
"""

from __future__ import annotations

from datetime import date

from django.test import TestCase

from apps.ai.agent_roles import AgentRole
from apps.ai.agent_registry import agent_registry
from apps.projects.models import (
    Archetype,
    Project,
    SetupPath,
    Specialization,
)
from apps.users.models import CustomUser

from apps.sprints.models import Sprint, SprintStatus, Task, TaskStatus
from apps.sprints.models.task import TaskDomain
from apps.sprints.serializers.task import TaskSerializer


class TaskResponderFieldTests(TestCase):
    def setUp(self) -> None:
        user = CustomUser.objects.create_user(
            email='owner@example.com', password='x', first_name='O',
        )
        project = Project.objects.create(
            user=user, name='P', archetype=Archetype.STARTUP_SENIOR,
            specialization=Specialization.FULLSTACK, setup_path=SetupPath.NEW,
        )
        self.sprint = Sprint.objects.create(
            project=project, number=1, code='TST', name='S',
            status=SprintStatus.ACTIVE,
            start_date=date(2026, 5, 1), end_date=date(2026, 5, 15),
        )

    def _responder(self, **kwargs) -> str:
        task = Task.objects.create(
            sprint=self.sprint, title='T', status=TaskStatus.TODO, **kwargs,
        )
        return TaskSerializer(task).data['responder_agent_slug']

    def _slug(self, role: str) -> str:
        return agent_registry.for_role(role).slug

    def test_should_send_a_frontend_ticket_to_the_frontend_senior(self) -> None:
        self.assertEqual(
            self._responder(domain=TaskDomain.FRONTEND),
            self._slug(AgentRole.SENIOR_FE),
        )

    def test_should_send_a_backend_ticket_to_the_backend_senior(self) -> None:
        self.assertEqual(
            self._responder(domain=TaskDomain.BACKEND),
            self._slug(AgentRole.SENIOR_BE),
        )

    def test_should_fall_back_to_the_em_on_a_generic_ticket(self) -> None:
        """`generic` is the planner's deliberate "no specialty" lens, so
        it reaches the generalist rather than an arbitrary specialist."""
        self.assertEqual(
            self._responder(domain=TaskDomain.GENERIC),
            self._slug(AgentRole.EM),
        )

    def test_should_still_name_somebody_without_a_domain(self) -> None:
        """A draft the planner has not lensed yet still renders the
        entry, and an entry with no name on it cannot be pressed."""
        self.assertEqual(self._responder(), self._slug(AgentRole.EM))

    def test_should_never_serve_a_blank_slug(self) -> None:
        for domain in [*TaskDomain.values, '']:
            with self.subTest(domain=domain):
                self.assertTrue(self._responder(domain=domain))

    def test_should_send_questions_to_the_teammate_writing_it(self) -> None:
        """Whoever is on the ticket knows it best, whatever its domain says."""
        writer = self._slug(AgentRole.SENIOR_BE)
        self.assertEqual(self._responder(domain=TaskDomain.FRONTEND, assignee_agent_slug=writer), writer)

    def test_should_cost_no_query(self) -> None:
        """Serialized once per row on a board. A per-task query here
        would be an N+1 that only shows up on a full sprint.

        Measured on the field alone rather than on `.data`, which
        builds the PR and review-round fields too and would report
        their queries as this one's.
        """
        task = Task.objects.create(
            sprint=self.sprint, title='T', status=TaskStatus.TODO,
            domain=TaskDomain.BACKEND,
        )
        with self.assertNumQueries(0):
            TaskSerializer().get_responder_agent_slug(task)
