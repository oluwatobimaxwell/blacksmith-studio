"""HTTP surface for clearing a conversation's history.

`DELETE` on the message *collection* is the clear — the detail route
already owns unsending a single message, so emptying the collection is
the natural other half rather than a bespoke action verb.

The service tests cover the rules; these cover the wiring: the right
status codes, and a `can_clear` flag the client can trust enough to
decide whether to draw the button.
"""

from __future__ import annotations

from django.urls import reverse
from rest_framework.test import APITestCase

from apps.ai.models import (
    AgentRun,
    Conversation,
    ConversationKind,
    ConversationParticipant,
    Message,
    MessageRole,
)
from apps.organizations.enums import ManagerRole, ManagerStatus
from apps.organizations.models import Organization, OrganizationManager
from apps.projects.models import (
    Archetype, Project, SetupPath, Specialization,
)
from apps.users.models import CustomUser


def _user(email: str) -> CustomUser:
    return CustomUser.objects.create_user(
        email=email, password='x', first_name='U',
    )


def _project(owner: CustomUser) -> Project:
    return Project.objects.create(
        user=owner, name='Atlas', archetype=Archetype.STARTUP_SENIOR,
        specialization=Specialization.FULLSTACK, setup_path=SetupPath.NEW,
    )


class ClearHistoryViewTests(APITestCase):
    def setUp(self) -> None:
        self.owner = _user('view-owner@example.com')
        self.project = _project(self.owner)
        self.convo = Conversation.objects.create(
            kind=ConversationKind.CHANNEL, project=self.project,
            topic='Sprint 01',
        )
        AgentRun.objects.create(conversation=self.convo, agent_slug='adaeze')
        ConversationParticipant.objects.create(
            conversation=self.convo, user=self.owner,
        )
        Message.objects.create(
            conversation=self.convo, role=MessageRole.USER,
            content_blocks=[{'type': 'text', 'text': 'hello'}],
            sender_user=self.owner,
        )

    @property
    def url(self) -> str:
        return reverse(
            'ai-conversation-messages',
            kwargs={'conversation_id': self.convo.pk},
        )

    def test_should_return_204_and_empty_the_thread(self) -> None:
        self.client.force_authenticate(self.owner)

        response = self.client.delete(self.url)

        self.assertEqual(response.status_code, 204)
        self.assertEqual(
            Message.objects.filter(conversation=self.convo).count(), 0,
        )

    def test_should_403_a_teammate_who_may_not_clear(self) -> None:
        teammate = _user('view-teammate@example.com')
        ConversationParticipant.objects.create(
            conversation=self.convo, user=teammate,
        )
        self.client.force_authenticate(teammate)

        response = self.client.delete(self.url)

        self.assertEqual(response.status_code, 403)
        self.assertEqual(Message.objects.count(), 1)

    def test_should_404_someone_with_no_claim_on_the_thread(self) -> None:
        self.client.force_authenticate(_user('view-stranger@example.com'))

        response = self.client.delete(self.url)

        self.assertEqual(response.status_code, 404)
        self.assertEqual(Message.objects.count(), 1)

    def test_should_401_an_anonymous_caller(self) -> None:
        response = self.client.delete(self.url)

        self.assertIn(response.status_code, (401, 403))
        self.assertEqual(Message.objects.count(), 1)

    def test_should_be_repeatable(self) -> None:
        """Clearing an already-empty thread is not an error — the
        button shouldn't punish a double click."""
        self.client.force_authenticate(self.owner)

        self.client.delete(self.url)
        response = self.client.delete(self.url)

        self.assertEqual(response.status_code, 204)

    def test_should_leave_the_listing_empty_afterwards(self) -> None:
        self.client.force_authenticate(self.owner)

        self.client.delete(self.url)
        listing = self.client.get(self.url)

        self.assertEqual(listing.status_code, 200)
        self.assertEqual(listing.data['results'], [])


class CanClearFlagTests(APITestCase):
    """The flag decides whether the client draws the button, so it has
    to answer per viewer, not per conversation."""

    def setUp(self) -> None:
        self.owner = _user('flag-owner@example.com')
        self.project = _project(self.owner)
        self.convo = Conversation.objects.create(
            kind=ConversationKind.CHANNEL, project=self.project,
            topic='Sprint 01',
        )
        ConversationParticipant.objects.create(
            conversation=self.convo, user=self.owner,
        )

    def _retrieve_as(self, user: CustomUser) -> bool:
        self.client.force_authenticate(user)
        url = reverse('conversation-detail', kwargs={'pk': self.convo.pk})
        response = self.client.get(url)
        self.assertEqual(response.status_code, 200)
        return response.data['capabilities']['can_clear']['state']

    def test_should_be_true_for_the_project_owner(self) -> None:
        self.assertTrue(self._retrieve_as(self.owner))

    def test_should_be_false_for_a_plain_teammate(self) -> None:
        teammate = _user('flag-teammate@example.com')
        ConversationParticipant.objects.create(
            conversation=self.convo, user=teammate,
        )
        self.assertFalse(self._retrieve_as(teammate))

    def test_should_be_true_for_an_academy_instructor(self) -> None:
        instructor = _user('flag-instructor@example.com')
        org = Organization.objects.create(
            name='Academy', slug='academy', created_by=self.owner,
        )
        self.project.organization = org
        self.project.save(update_fields=['organization'])
        OrganizationManager.objects.create(
            organization=org, user=instructor,
            role=ManagerRole.INSTRUCTOR, status=ManagerStatus.ACTIVE,
        )
        ConversationParticipant.objects.create(
            conversation=self.convo, user=instructor,
        )

        self.assertTrue(self._retrieve_as(instructor))


class ArchiveChannelPermissionTests(APITestCase):
    """Archiving can't be undone, so it decides the fate of a shared
    room rather than taking part in it — same authority as clearing,
    and the same capability behind both."""

    def setUp(self) -> None:
        self.owner = _user('archive-owner@example.com')
        self.project = _project(self.owner)
        self.convo = Conversation.objects.create(
            kind=ConversationKind.CHANNEL, project=self.project,
            topic='Sprint 01',
        )
        ConversationParticipant.objects.create(
            conversation=self.convo, user=self.owner,
        )

    def _url(self) -> str:
        return reverse('conversation-close', kwargs={'pk': self.convo.pk})

    def test_should_let_the_project_owner_archive(self) -> None:
        self.client.force_authenticate(self.owner)

        response = self.client.post(self._url())

        self.assertEqual(response.status_code, 200)
        self.convo.refresh_from_db()
        self.assertEqual(self.convo.status, 'closed')

    def test_should_refuse_a_plain_participant(self) -> None:
        teammate = _user('archive-teammate@example.com')
        ConversationParticipant.objects.create(
            conversation=self.convo, user=teammate,
        )
        self.client.force_authenticate(teammate)

        response = self.client.post(self._url())

        self.assertEqual(response.status_code, 403)
        self.convo.refresh_from_db()
        self.assertEqual(self.convo.status, 'open')

    def test_should_advertise_archive_alongside_clear(self) -> None:
        """Both buttons live in one menu and share one rule, so the
        payload has to answer for both."""
        self.client.force_authenticate(self.owner)
        url = reverse('conversation-detail', kwargs={'pk': self.convo.pk})

        caps = self.client.get(url).data['capabilities']

        self.assertTrue(caps['can_archive']['state'])
        self.assertTrue(caps['can_clear']['state'])
