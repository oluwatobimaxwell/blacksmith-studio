"""End-to-end tests for the projects API."""

from django.contrib.auth import get_user_model
from django.urls import reverse
from rest_framework import status
from rest_framework.test import APITestCase

from apps.ai.__tests__._stand_in_team import StandInTeam
from apps.projects.models import (
    Archetype,
    Project,
    ProjectStatus,
    SetupPath,
    SetupStatus,
    SetupStep,
    Specialization,
)


User = get_user_model()


VALID_CREATE_PAYLOAD = {
    'name': 'Lendkit',
    'archetype': Archetype.STARTUP_SENIOR,
    'specialization': Specialization.FULLSTACK,
    'setup_path': SetupPath.NEW,
}


class ProjectsApiTests(StandInTeam, APITestCase):
    def setUp(self):
        self.user = User.objects.create_user(
            email='tobi@example.com', password='hunter2hunter2', first_name='Tobi'
        )
        # Signup lands users on Free (Lite-level: 1 project cap). Tests
        # that create multiple projects need a tier with headroom;
        # upgrade to Plus so quota isn't the thing under test.
        from apps.billing.services import BillingSubjectService
        from apps.billing.__tests__.factories import upgrade_subject_to_plan
        upgrade_subject_to_plan(
            BillingSubjectService().for_user_subject(self.user), 'plus',
        )
        self.client.force_authenticate(self.user)
        self.list_url = reverse('project-list')

    def _create(self, **overrides) -> dict:
        payload = {**VALID_CREATE_PAYLOAD, **overrides}
        resp = self.client.post(self.list_url, payload, format='json')
        self.assertEqual(resp.status_code, status.HTTP_201_CREATED, resp.data)
        return resp.data

    def test_create_requires_name_and_path(self):
        # Archetype and specialization are no longer asked here: they
        # come from the account's training identity
        # (`ProjectIdentityService`). A blank account still gets a 400
        # naming them — see `tests_project_identity`.
        resp = self.client.post(self.list_url, {}, format='json')
        self.assertEqual(resp.status_code, status.HTTP_400_BAD_REQUEST)
        for field in ('name', 'setup_path'):
            self.assertIn(field, resp.data)

    def test_create_returns_active_with_incomplete_setup(self):
        project = self._create()
        self.assertEqual(project['status'], ProjectStatus.ACTIVE)
        self.assertEqual(project['setup_status'], SetupStatus.INCOMPLETE)
        self.assertEqual(project['setup_step'], SetupStep.CONNECT_GITHUB)
        self.assertEqual(project['archetype'], Archetype.STARTUP_SENIOR)
        self.assertEqual(project['specialization'], Specialization.FULLSTACK)

    def test_retrieve_by_id(self):
        created = self._create()
        url = reverse('project-detail', args=[created['id']])
        resp = self.client.get(url)
        self.assertEqual(resp.status_code, status.HTTP_200_OK)
        self.assertEqual(resp.data['id'], created['id'])

    def test_list_filters_by_status(self):
        active = self._create()
        archived = self._create(name='Beacon')
        self.client.patch(
            reverse('project-detail', args=[archived['id']]),
            {'status': ProjectStatus.ARCHIVED},
            format='json',
        )

        active_only = self.client.get(self.list_url, {'status': 'active'}).data
        self.assertEqual(active_only['count'], 1)
        self.assertEqual(active_only['results'][0]['id'], active['id'])
        archived_only = self.client.get(self.list_url, {'status': 'archived'}).data
        self.assertEqual(archived_only['count'], 1)

    def test_patch_advances_setup_step(self):
        project = self._create()
        url = reverse('project-detail', args=[project['id']])
        resp = self.client.patch(
            url, {'setup_step': SetupStep.CONNECT_GITHUB}, format='json'
        )
        self.assertEqual(resp.status_code, status.HTTP_200_OK)
        self.assertEqual(resp.data['setup_step'], SetupStep.CONNECT_GITHUB)

    def test_patch_setup_status_transitions_to_complete(self):
        project = self._create()
        url = reverse('project-detail', args=[project['id']])
        resp = self.client.patch(
            url, {'setup_status': SetupStatus.COMPLETE}, format='json'
        )
        self.assertEqual(resp.status_code, status.HTTP_200_OK)
        self.assertEqual(resp.data['setup_status'], SetupStatus.COMPLETE)

    def test_patch_setup_step_rejected_after_setup_complete(self):
        project = self._create()
        detail = reverse('project-detail', args=[project['id']])
        self.client.patch(detail, {'setup_status': SetupStatus.COMPLETE}, format='json')
        resp = self.client.patch(
            detail, {'setup_step': SetupStep.PLAN_PREVIEW}, format='json'
        )
        self.assertEqual(resp.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn('setup_step', resp.data)

    def test_status_archive_transition_allowed(self):
        project = self._create()
        url = reverse('project-detail', args=[project['id']])
        resp = self.client.patch(url, {'status': ProjectStatus.ARCHIVED}, format='json')
        self.assertEqual(resp.status_code, status.HTTP_200_OK)
        self.assertEqual(resp.data['status'], ProjectStatus.ARCHIVED)

    def test_status_revive_from_archived_rejected(self):
        project = self._create()
        url = reverse('project-detail', args=[project['id']])
        self.client.patch(url, {'status': ProjectStatus.ARCHIVED}, format='json')
        resp = self.client.patch(url, {'status': ProjectStatus.ACTIVE}, format='json')
        self.assertEqual(resp.status_code, status.HTTP_400_BAD_REQUEST)

    def test_user_cannot_access_other_users_project(self):
        other = User.objects.create_user(
            email='someone@example.com', password='hunter2hunter2', first_name='Other'
        )
        other_project = Project.objects.create(
            user=other, **VALID_CREATE_PAYLOAD
        )
        url = reverse('project-detail', args=[other_project.id])
        resp = self.client.get(url)
        self.assertEqual(resp.status_code, status.HTTP_404_NOT_FOUND)

    def test_should_auto_derive_project_code_from_name(self) -> None:
        project = self._create(name='Lendkit')
        self.assertEqual(project['code'], 'LENDKI')

    def test_should_suffix_project_code_on_collision_per_user(self) -> None:
        p1 = self._create(name='Lendkit')
        p2 = self._create(name='Lendkit Two')  # → "LT"
        p3 = self._create(name='Lendkit')  # collides with p1's LENDKI
        self.assertEqual(p1['code'], 'LENDKI')
        self.assertEqual(p2['code'], 'LT')
        self.assertEqual(p3['code'], 'LENDKI2')

    def test_should_leave_code_blank_when_name_has_no_letters(self) -> None:
        project = Project.objects.create(user=self.user, name='2024', **{
            k: v for k, v in VALID_CREATE_PAYLOAD.items() if k != 'name'
        })
        self.assertEqual(project.code, '')

    def test_unauthenticated_request_is_rejected(self):
        self.client.force_authenticate(None)
        resp = self.client.get(self.list_url)
        self.assertEqual(resp.status_code, status.HTTP_401_UNAUTHORIZED)

    # ── Intro walkthrough ───────────────────────────────────────────────

    def test_create_returns_null_intro_completed_at(self):
        project = self._create()
        # Fresh projects haven't seen the intro — null means "show it".
        self.assertIsNone(project['intro_completed_at'])

    def test_complete_intro_sets_timestamp_and_returns_project(self):
        project = self._create()
        url = reverse('project-intro-complete', args=[project['id']])
        resp = self.client.post(url)
        self.assertEqual(resp.status_code, status.HTTP_200_OK)
        self.assertIsNotNone(resp.data['intro_completed_at'])
        # Round-trip: a subsequent GET sees the same value.
        detail = self.client.get(
            reverse('project-detail', args=[project['id']]),
        )
        self.assertEqual(
            detail.data['intro_completed_at'],
            resp.data['intro_completed_at'],
        )

    def test_complete_intro_is_idempotent(self):
        project = self._create()
        url = reverse('project-intro-complete', args=[project['id']])
        first = self.client.post(url)
        # Posting again must NOT shift the timestamp — the "first done at"
        # is the meaningful read, not "last poked at".
        second = self.client.post(url)
        self.assertEqual(second.status_code, status.HTTP_200_OK)
        self.assertEqual(
            first.data['intro_completed_at'],
            second.data['intro_completed_at'],
        )

    def test_complete_intro_field_is_read_only_via_patch(self):
        project = self._create()
        url = reverse('project-detail', args=[project['id']])
        # Even if a client tries to flip the flag through the standard
        # update path, the serializer treats the field as read-only.
        resp = self.client.patch(
            url, {'intro_completed_at': '2020-01-01T00:00:00Z'}, format='json',
        )
        self.assertEqual(resp.status_code, status.HTTP_200_OK)
        self.assertIsNone(resp.data['intro_completed_at'])

    def test_complete_intro_404_for_other_users_project(self):
        other = User.objects.create_user(
            email='other@example.com', password='hunter2hunter2',
        )
        other_project = Project.objects.create(
            user=other, **VALID_CREATE_PAYLOAD
        )
        url = reverse('project-intro-complete', args=[other_project.id])
        resp = self.client.post(url)
        self.assertEqual(resp.status_code, status.HTTP_404_NOT_FOUND)

    # ── Default channels seeded at project creation ─────────────────────

    def test_create_seeds_six_default_channels(self):
        from apps.ai.models import Conversation, ConversationKind
        from apps.ai.services.default_channels import JUNIOR_IC_CHANNELS

        project = self._create()
        channels = Conversation.objects.filter(
            project_id=project['id'],
            kind=ConversationKind.CHANNEL,
            is_default=True,
        )
        self.assertEqual(channels.count(), len(JUNIOR_IC_CHANNELS))

        seeded_titles = set(channels.values_list('title', flat=True))
        expected_titles = {spec.title for spec in JUNIOR_IC_CHANNELS}
        self.assertEqual(seeded_titles, expected_titles)

    def test_seeded_channels_are_pinned_and_default(self):
        from apps.ai.models import Conversation

        project = self._create()
        for convo in Conversation.objects.filter(project_id=project['id']):
            self.assertTrue(convo.is_pinned)
            self.assertTrue(convo.is_default)

    def test_seeded_channels_include_user_and_role_specific_agents(self):
        from apps.ai.models import Conversation
        from apps.ai.services.default_channels import JUNIOR_IC_CHANNELS

        project = self._create()
        # Verify membership for the planning channel — leadership-only,
        # so we know the role-key → slug routing is wiring correctly.
        planning_spec = next(
            spec for spec in JUNIOR_IC_CHANNELS if spec.title == 'planning'
        )
        planning = Conversation.objects.get(
            project_id=project['id'], title='planning',
        )
        agent_slugs = set(
            planning.participants
            .exclude(agent_slug='')
            .values_list('agent_slug', flat=True)
        )
        # Each role_key on the spec must resolve to one agent in the
        # planning room.
        self.assertEqual(
            len(agent_slugs), len(planning_spec.member_role_keys),
        )
        # The creating user is the only human participant.
        self.assertTrue(
            planning.participants
            .filter(user=self.user).exists()
        )

    def test_seeding_is_idempotent(self):
        from apps.ai.models import Conversation
        from apps.ai.services.default_channels import seed_default_channels, JUNIOR_IC_CHANNELS

        project_data = self._create()
        project = Project.objects.get(id=project_data['id'])
        # Re-run the seeding service directly — it must not create
        # duplicate channels for the same project.
        seed_default_channels(project=project, user=self.user)
        seed_default_channels(project=project, user=self.user)
        count = Conversation.objects.filter(
            project=project, is_default=True,
        ).count()
        self.assertEqual(count, len(JUNIOR_IC_CHANNELS))


class ProjectArcEndpointTests(APITestCase):
    """`GET /api/projects/<id>/arc/` returns the caller's own latest
    ProjectArc on the project, or 204 when they have none yet. The arc
    is per-member — a member never sees another member's arc."""

    def setUp(self):
        self.user = User.objects.create_user(
            email='arc@example.com', password='hunter2hunter2', first_name='Tobi',
        )
        self.client.force_authenticate(self.user)
        self.project = Project.objects.create(
            user=self.user, name='Lendkit',
            archetype=Archetype.STARTUP_SENIOR,
            specialization=Specialization.FULLSTACK,
            setup_path=SetupPath.NEW,
        )
        self.url = reverse('project-arc', args=[str(self.project.id)])

    def test_returns_204_when_no_arc(self):
        resp = self.client.get(self.url)
        self.assertEqual(resp.status_code, status.HTTP_204_NO_CONTENT)

    def test_returns_latest_version_when_multiple_exist(self):
        from apps.projects.models import ProjectArc

        ProjectArc.objects.create(
            project=self.project, user=self.user, version=1,
            narrative='Old arc — superseded after the first retro.',
        )
        ProjectArc.objects.create(
            project=self.project, user=self.user, version=2,
            narrative='Refined arc — reflects what sprint 1 showed.',
        )
        resp = self.client.get(self.url)
        self.assertEqual(resp.status_code, status.HTTP_200_OK)
        self.assertEqual(resp.data['version'], 2)
        self.assertIn('Refined arc', resp.data['narrative'])

    def test_returns_callers_own_arc_not_another_members(self):
        from apps.projects.models import ProjectArc, ProjectMembership

        member = User.objects.create_user(
            email='member@example.com', password='x', first_name='Ada',
        )
        ProjectMembership.objects.create(project=self.project, user=member)
        ProjectArc.objects.create(
            project=self.project, user=self.user, version=1,
            narrative="The owner's arc — not the member's.",
        )
        ProjectArc.objects.create(
            project=self.project, user=member, version=1,
            narrative="Ada's own arc, scoped to her.",
        )
        self.client.force_authenticate(member)
        resp = self.client.get(self.url)
        self.assertEqual(resp.status_code, status.HTTP_200_OK)
        self.assertIn("Ada's own arc", resp.data['narrative'])

    def test_204_when_member_has_no_arc_yet(self):
        from apps.projects.models import ProjectArc, ProjectMembership

        member = User.objects.create_user(
            email='member2@example.com', password='x', first_name='Ola',
        )
        ProjectMembership.objects.create(project=self.project, user=member)
        # Owner has an arc; the member does not.
        ProjectArc.objects.create(
            project=self.project, user=self.user, version=1,
            narrative="The owner's arc only.",
        )
        self.client.force_authenticate(member)
        resp = self.client.get(self.url)
        self.assertEqual(resp.status_code, status.HTTP_204_NO_CONTENT)

    def test_other_users_project_not_accessible(self):
        from apps.projects.models import ProjectArc

        ProjectArc.objects.create(
            project=self.project, user=self.user, version=1,
            narrative='Not yours.',
        )
        other = User.objects.create_user(
            email='other@example.com', password='x', first_name='Other',
        )
        self.client.force_authenticate(other)
        resp = self.client.get(self.url)
        self.assertEqual(resp.status_code, status.HTTP_404_NOT_FOUND)


class DefaultChannelDeleteGuardTests(APITestCase):
    """Default channels are protected from deletion — `DELETE` returns
    403 with a useful message, but the row stays."""

    def setUp(self):
        self.user = User.objects.create_user(
            email='apprentice@example.com', password='hunter2hunter2',
        )
        self.client: APIClient
        self.client.force_authenticate(self.user)
        # Trigger the seeding hook by creating a project the normal way.
        resp = self.client.post(
            reverse('project-list'),
            VALID_CREATE_PAYLOAD,
            format='json',
        )
        self.assertEqual(resp.status_code, status.HTTP_201_CREATED)
        self.project_id = resp.data['id']

    def test_should_reject_delete_on_default_channel(self):
        from apps.ai.models import Conversation

        general = Conversation.objects.get(
            project_id=self.project_id, title='general',
        )
        url = reverse('conversation-detail', args=[general.id])
        resp = self.client.delete(url)
        self.assertEqual(resp.status_code, status.HTTP_403_FORBIDDEN)
        # Row is still there.
        self.assertTrue(
            Conversation.objects.filter(id=general.id).exists(),
        )

    def test_should_allow_delete_on_non_default_channel(self):
        from apps.ai.models import (
            Conversation,
            ConversationKind,
            ConversationParticipant,
        )

        # A user-created channel (no `is_default` flag) — should be
        # deletable.
        convo = Conversation.objects.create(
            kind=ConversationKind.CHANNEL,
            title='scratch',
            topic='scratch space',
            project_id=self.project_id,
            created_by_user=self.user,
        )
        ConversationParticipant.objects.create(conversation=convo, user=self.user)
        url = reverse('conversation-detail', args=[convo.id])
        resp = self.client.delete(url)
        self.assertEqual(resp.status_code, status.HTTP_204_NO_CONTENT)
        self.assertFalse(
            Conversation.objects.filter(id=convo.id).exists(),
        )


class DefaultChannelListOrderingTests(APITestCase):
    """Pinned channels (the seeded defaults) sort before non-pinned in
    the list endpoint, regardless of when they were last active."""

    def setUp(self):
        self.user = User.objects.create_user(
            email='apprentice@example.com', password='hunter2hunter2',
        )
        self.client: APIClient
        self.client.force_authenticate(self.user)
        resp = self.client.post(
            reverse('project-list'),
            VALID_CREATE_PAYLOAD,
            format='json',
        )
        self.project_id = resp.data['id']

    def test_should_list_pinned_channels_first(self):
        from datetime import timedelta
        from django.utils import timezone

        from apps.ai.models import (
            Conversation,
            ConversationKind,
            ConversationParticipant,
        )

        # Create a NON-default channel that's *more recently active*
        # than the seeded defaults. Pinned-first sort should still put
        # the defaults above it.
        recent_convo = Conversation.objects.create(
            kind=ConversationKind.CHANNEL,
            title='spike',
            topic='hot off the press',
            project_id=self.project_id,
            created_by_user=self.user,
            last_message_at=timezone.now() + timedelta(hours=1),
        )
        ConversationParticipant.objects.create(
            conversation=recent_convo, user=self.user,
        )

        resp = self.client.get('/api/ai/conversations/')
        results = resp.data['results']
        # Every result with is_pinned=True must come before any
        # is_pinned=False — strict ordering guarantee.
        seen_unpinned = False
        for row in results:
            if not row['is_pinned']:
                seen_unpinned = True
            elif seen_unpinned:
                self.fail(
                    'Pinned channel appeared after an un-pinned one — '
                    'is_pinned DESC sort is broken.',
                )

    def test_should_anchor_general_at_the_top(self):
        from datetime import timedelta

        from django.utils import timezone

        from apps.ai.models import Conversation

        # Bump every other default channel's activity to *after* now so
        # they would normally beat #general on the activity tiebreaker.
        # The is_root_channel anchor must override that.
        Conversation.objects.filter(
            project_id=self.project_id, is_default=True,
        ).exclude(title='general').update(
            last_message_at=timezone.now() + timedelta(hours=1),
        )

        resp = self.client.get('/api/ai/conversations/')
        titles = [row['title'] for row in resp.data['results']]
        self.assertEqual(
            titles[0], 'general',
            f"#general should be first, got: {titles}",
        )
