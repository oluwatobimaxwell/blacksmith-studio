"""Tests for `ConversationLookupService.get_or_create` — one case per
kind, plus the miss-then-create fallback path.

Uses `AgentService.start_conversation` as the seed so existing rows
are wired the same way the create path builds them."""

from __future__ import annotations

from django.test import TestCase

from apps.ai.__tests__._stand_in_team import StandInTeam
from apps.projects.models import Project, ProjectMembership
from apps.users.models import CustomUser

from apps.ai.models import Conversation, ConversationKind
from apps.ai.services.agent_service import AgentService
from apps.ai.services.conversation_lookup_service import ConversationLookupService


def _make_user(email: str) -> CustomUser:
    return CustomUser.objects.create_user(
        email=email, password='hunter22', first_name=email.split('@')[0],
    )


def _make_project(owner: CustomUser, name: str = 'Lendkit') -> Project:
    return Project.objects.create(
        user=owner,
        name=name,
        archetype='startup-senior',
        specialization='fullstack',
        setup_path='new',
    )


class GetOrCreateOneToOneAgentTests(StandInTeam, TestCase):
    def setUp(self) -> None:
        self.agent_service = AgentService()
        self.lookup = ConversationLookupService(agent_service=self.agent_service)
        self.user = _make_user('apprentice@example.com')
        self.project = _make_project(self.user)

    def test_should_return_existing_dm_with_same_agent(self) -> None:
        seed = self.agent_service.start_conversation(
            user=self.user,
            kind=ConversationKind.ONE_TO_ONE,
            agent_slugs=['adaeze'],
            project_id=str(self.project.id),
        )
        found, created = self.lookup.get_or_create(
            user=self.user,
            kind=ConversationKind.ONE_TO_ONE,
            agent_slugs=['adaeze'],
            project_id=str(self.project.id),
        )
        self.assertFalse(created)
        self.assertEqual(found.pk, seed.pk)

    def test_should_create_when_no_dm_exists(self) -> None:
        found, created = self.lookup.get_or_create(
            user=self.user,
            kind=ConversationKind.ONE_TO_ONE,
            agent_slugs=['adaeze'],
            project_id=str(self.project.id),
        )
        self.assertTrue(created)
        self.assertEqual(found.kind, ConversationKind.ONE_TO_ONE)
        self.assertEqual(Conversation.objects.count(), 1)

    def test_should_not_return_dm_with_a_different_agent(self) -> None:
        self.agent_service.start_conversation(
            user=self.user,
            kind=ConversationKind.ONE_TO_ONE,
            agent_slugs=['adaeze'],
            project_id=str(self.project.id),
        )
        found, created = self.lookup.get_or_create(
            user=self.user,
            kind=ConversationKind.ONE_TO_ONE,
            agent_slugs=['maya'],
            project_id=str(self.project.id),
        )
        self.assertTrue(created)
        self.assertNotEqual(
            found.pk,
            Conversation.objects.filter(
                participants__agent_slug='adaeze',
            ).first().pk,
        )
        self.assertEqual(Conversation.objects.count(), 2)

    def test_should_isolate_dms_by_project(self) -> None:
        other_project = _make_project(self.user, name='Beacon')
        self.agent_service.start_conversation(
            user=self.user,
            kind=ConversationKind.ONE_TO_ONE,
            agent_slugs=['adaeze'],
            project_id=str(self.project.id),
        )
        _, created = self.lookup.get_or_create(
            user=self.user,
            kind=ConversationKind.ONE_TO_ONE,
            agent_slugs=['adaeze'],
            project_id=str(other_project.id),
        )
        self.assertTrue(created)
        self.assertEqual(Conversation.objects.count(), 2)


class GetOrCreatePeerDmTests(StandInTeam, TestCase):
    def setUp(self) -> None:
        self.agent_service = AgentService()
        self.lookup = ConversationLookupService(agent_service=self.agent_service)
        self.user = _make_user('apprentice@example.com')
        self.peer = _make_user('peer@example.com')
        self.project = _make_project(self.user)
        ProjectMembership.objects.create(
            project=self.project, user=self.peer,
            archetype='startup-senior', specialization='fullstack',
        )

    def test_should_return_existing_peer_dm(self) -> None:
        seed = self.agent_service.start_conversation(
            user=self.user,
            kind=ConversationKind.ONE_TO_ONE,
            agent_slugs=[],
            project_id=str(self.project.id),
            extra_user_ids=[str(self.peer.id)],
        )
        found, created = self.lookup.get_or_create(
            user=self.user,
            kind=ConversationKind.ONE_TO_ONE,
            agent_slugs=[],
            project_id=str(self.project.id),
            extra_user_ids=[str(self.peer.id)],
        )
        self.assertFalse(created)
        self.assertEqual(found.pk, seed.pk)

    def test_should_not_confuse_a_peer_dm_with_an_agent_dm(self) -> None:
        self.agent_service.start_conversation(
            user=self.user,
            kind=ConversationKind.ONE_TO_ONE,
            agent_slugs=['adaeze'],
            project_id=str(self.project.id),
        )
        _, created = self.lookup.get_or_create(
            user=self.user,
            kind=ConversationKind.ONE_TO_ONE,
            agent_slugs=[],
            project_id=str(self.project.id),
            extra_user_ids=[str(self.peer.id)],
        )
        self.assertTrue(created)


class GetOrCreateSoloPerProjectTests(StandInTeam, TestCase):
    """`onboarding`, `kickoff`, `growth_review` — one row per (user, project)."""

    def setUp(self) -> None:
        self.agent_service = AgentService()
        self.lookup = ConversationLookupService(agent_service=self.agent_service)
        self.user = _make_user('apprentice@example.com')
        self.project = _make_project(self.user)

    def test_should_return_the_single_growth_review_per_project(self) -> None:
        seed = self.agent_service.start_conversation(
            user=self.user,
            kind=ConversationKind.GROWTH_REVIEW,
            agent_slugs=['adaeze'],
            project_id=str(self.project.id),
        )
        found, created = self.lookup.get_or_create(
            user=self.user,
            kind=ConversationKind.GROWTH_REVIEW,
            agent_slugs=['adaeze'],
            project_id=str(self.project.id),
        )
        self.assertFalse(created)
        self.assertEqual(found.pk, seed.pk)

    def test_should_create_kickoff_when_none_exists(self) -> None:
        _, created = self.lookup.get_or_create(
            user=self.user,
            kind=ConversationKind.KICKOFF,
            agent_slugs=['adaeze'],
            project_id=str(self.project.id),
        )
        self.assertTrue(created)


class GetOrCreateChannelTests(StandInTeam, TestCase):
    def setUp(self) -> None:
        self.agent_service = AgentService()
        self.lookup = ConversationLookupService(agent_service=self.agent_service)
        self.user = _make_user('apprentice@example.com')
        self.project = _make_project(self.user)

    def test_should_return_channel_matching_topic(self) -> None:
        seed = self.agent_service.start_conversation(
            user=self.user,
            kind=ConversationKind.CHANNEL,
            agent_slugs=['adaeze'],
            project_id=str(self.project.id),
            topic='Sprint planning',
        )
        found, created = self.lookup.get_or_create(
            user=self.user,
            kind=ConversationKind.CHANNEL,
            agent_slugs=['adaeze'],
            project_id=str(self.project.id),
            topic='Sprint planning',
        )
        self.assertFalse(created)
        self.assertEqual(found.pk, seed.pk)

    def test_should_create_channel_when_topic_differs(self) -> None:
        self.agent_service.start_conversation(
            user=self.user,
            kind=ConversationKind.CHANNEL,
            agent_slugs=['adaeze'],
            project_id=str(self.project.id),
            topic='Sprint planning',
        )
        _, created = self.lookup.get_or_create(
            user=self.user,
            kind=ConversationKind.CHANNEL,
            agent_slugs=['adaeze'],
            project_id=str(self.project.id),
            topic='Roadmap',
        )
        self.assertTrue(created)
