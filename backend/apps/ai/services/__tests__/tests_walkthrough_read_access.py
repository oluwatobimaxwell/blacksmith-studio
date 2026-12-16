"""Who can read a walkthrough back.

The apprentice, obviously. And their instructor — on a team project
the account of the work is the most useful thing the instructor gets,
more than the PR, which shows what was written but not what was
understood.

Read only, and that is the half most worth pinning. An instructor is
not a participant: a conversation somebody can join uninvited is a
different and worse thing than one they can read.
"""

from __future__ import annotations

from django.test import TestCase

from apps.ai.models import Conversation, ConversationKind, ConversationParticipant
from apps.ai.services.agent_service import AgentService
from apps.ai.services.exceptions import ConversationAccessDenied
from apps.organizations.enums import ManagerRole, ManagerStatus
from apps.organizations.models import OrganizationManager
from apps.organizations.services import OrganizationService
from apps.projects.models import (
    Archetype,
    Project,
    ProjectMembership,
    ProjectMode,
    SetupPath,
    Specialization,
)
from apps.users.models import CustomUser


def _user(email: str) -> CustomUser:
    return CustomUser.objects.create_user(
        email=email, password='x', first_name='U',
    )


class WalkthroughReadAccessTests(TestCase):
    def setUp(self) -> None:
        self.founder = _user('founder@example.com')
        self.org = OrganizationService().create_academy(
            name='Acme', owner=self.founder, billing_email='b@x.io',
        )
        self.apprentice = _user('apprentice@example.com')
        self.project = Project.objects.create(
            user=self.apprentice, name='Atlas',
            organization=self.org,
            archetype=Archetype.STARTUP_SENIOR,
            specialization=Specialization.FULLSTACK,
            setup_path=SetupPath.NEW,
            mode=ProjectMode.APPRENTICESHIP,
        )
        self.conversation = Conversation.objects.create(
            kind=ConversationKind.WALKTHROUGH, project=self.project,
        )
        ConversationParticipant.objects.create(
            conversation=self.conversation, user=self.apprentice,
        )

    def _manager(self, email: str, role: str) -> CustomUser:
        user = _user(email)
        OrganizationManager.objects.create(
            organization=self.org, user=user,
            role=role, status=ManagerStatus.ACTIVE,
        )
        return user

    def _read(self, user: CustomUser):
        return AgentService().list_messages(
            user=user, conversation_id=str(self.conversation.pk),
        )

    def test_should_let_the_apprentice_read_their_own(self) -> None:
        self.assertEqual(list(self._read(self.apprentice)), [])

    def test_should_let_an_instructor_read_it(self) -> None:
        instructor = self._manager('instructor@example.com', ManagerRole.INSTRUCTOR)

        self.assertEqual(list(self._read(instructor)), [])

    def test_should_let_an_org_admin_read_it(self) -> None:
        admin = self._manager('admin@example.com', ManagerRole.ADMIN)

        self.assertEqual(list(self._read(admin)), [])

    def test_should_refuse_a_billing_manager(self) -> None:
        # Billing is not a teaching seat, and `can_view_project` says so.
        billing = self._manager('billing@example.com', ManagerRole.BILLING)

        with self.assertRaises(ConversationAccessDenied):
            self._read(billing)

    def test_should_refuse_an_instructor_from_another_org(self) -> None:
        outsider = _user('elsewhere@example.com')
        other_org = OrganizationService().create_academy(
            name='Other', owner=outsider, billing_email='o@x.io',
        )
        OrganizationManager.objects.filter(
            organization=other_org, user=outsider,
        ).update(role=ManagerRole.INSTRUCTOR)

        with self.assertRaises(ConversationAccessDenied):
            self._read(outsider)

    def test_should_refuse_an_ordinary_project_member(self) -> None:
        # Being on the roster is not a teaching seat either. A
        # walkthrough is not team-readable.
        peer = _user('peer@example.com')
        ProjectMembership.objects.create(project=self.project, user=peer)

        with self.assertRaises(ConversationAccessDenied):
            self._read(peer)

    def test_should_not_widen_reading_into_posting(self) -> None:
        # The important half. An instructor may read the account; they
        # may not turn up inside the conversation and take part in it.
        instructor = self._manager('instructor@example.com', ManagerRole.INSTRUCTOR)

        with self.assertRaises(ConversationAccessDenied):
            AgentService().send_message(
                user=instructor,
                conversation_id=str(self.conversation.pk),
                content='Let me jump in here.',
            )

    def test_should_not_widen_reading_of_other_conversation_kinds(self) -> None:
        # Only the walkthrough is opened up. An instructor must not be
        # able to read the apprentice's DMs on the same reasoning.
        dm = Conversation.objects.create(
            kind=ConversationKind.ONE_TO_ONE, project=self.project,
        )
        ConversationParticipant.objects.create(
            conversation=dm, user=self.apprentice,
        )
        instructor = self._manager('instructor@example.com', ManagerRole.INSTRUCTOR)

        with self.assertRaises(ConversationAccessDenied):
            AgentService().list_messages(
                user=instructor, conversation_id=str(dm.pk),
            )
