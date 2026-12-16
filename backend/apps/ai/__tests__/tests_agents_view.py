"""HTTP-level tests for the agent registry endpoint."""

from __future__ import annotations

from rest_framework.test import APIClient, APITestCase

from apps.ai.__tests__._stand_in_team import StandInTeam
from apps.users.models import CustomUser

from apps.ai.agent_registry import agent_registry
from apps.ai.framework.persona import CONTACT_EMAIL


class AgentListEndpointTests(StandInTeam, APITestCase):
    def setUp(self) -> None:
        self.user = CustomUser.objects.create_user(
            email='apprentice@example.com',
            password='hunter22',
            first_name='Apprentice',
        )
        self.client: APIClient
        self.client.force_authenticate(user=self.user)

    def test_should_return_the_full_team(self) -> None:
        response = self.client.get('/api/ai/agents/')
        self.assertEqual(response.status_code, 200)
        slugs = [a['slug'] for a in response.data]
        self.assertEqual(set(slugs), set(agent_registry.teammates.keys()))

    def test_should_preserve_registry_order(self) -> None:
        response = self.client.get('/api/ai/agents/')
        slugs = [a['slug'] for a in response.data]
        self.assertEqual(slugs, list(agent_registry.teammates.keys()))

    def test_should_expose_identity_fields_only(self) -> None:
        response = self.client.get('/api/ai/agents/')
        em = next(a for a in response.data if a['slug'] == 'adaeze')
        self.assertEqual(em['name'], 'Adaeze')
        self.assertEqual(em['role'], 'Engineering Manager')
        self.assertIn('/static/agents/512/adaeze.webp', em['avatar_url'])
        self.assertEqual(em['email'], CONTACT_EMAIL)
        self.assertEqual(em['phone'], agent_registry.get('adaeze').persona.phone)
        self.assertEqual(
            set(em.keys()),
            {
                'slug', 'name', 'role', 'pronouns', 'intro',
                'email', 'phone', 'avatar_url', 'latest_message',
                'has_unread', 'team', 'role_key', 'duties',
            },
        )

    def test_should_include_team_metadata_per_agent(self) -> None:
        """Every agent ships its sub-team — id for the FE to group on,
        plus label/short_label/description/order for display."""
        response = self.client.get('/api/ai/agents/')
        em = next(a for a in response.data if a['slug'] == 'adaeze')
        self.assertEqual(em['team']['id'], 'engineering')
        self.assertEqual(em['team']['label'], 'Engineering Core')
        self.assertEqual(em['team']['order'], 3)
        self.assertTrue(em['team']['description'])

    def test_should_return_null_latest_message_when_no_dm_yet(self) -> None:
        response = self.client.get('/api/ai/agents/')
        em = next(a for a in response.data if a['slug'] == 'adaeze')
        self.assertIsNone(em['latest_message'])
        # And the unread flag must be False — no DM means nothing to read.
        self.assertFalse(em['has_unread'])

    def test_has_unread_should_be_false_when_dm_has_no_messages(self) -> None:
        """An empty DM (created via find-or-create but never written
        to) must not light up the unread dot."""
        from apps.ai.models import (
            AgentRun,
            Conversation,
            ConversationKind,
            ConversationParticipant,
        )
        convo = Conversation.objects.create(kind=ConversationKind.ONE_TO_ONE)
        ConversationParticipant.objects.create(conversation=convo, user=self.user)
        ConversationParticipant.objects.create(
            conversation=convo, agent_slug='adaeze',
        )
        AgentRun.objects.create(conversation=convo, agent_slug='adaeze')

        response = self.client.get('/api/ai/agents/')
        em = next(a for a in response.data if a['slug'] == 'adaeze')
        self.assertFalse(em['has_unread'])

    def test_has_unread_should_scope_to_project_id(self) -> None:
        """A DM on Project B must not light up the unread dot when the
        sidebar is scoped to Project A — this is the exact regression
        the user reported."""
        from apps.ai.models import (
            AgentRun,
            Conversation,
            ConversationKind,
            ConversationParticipant,
            Message,
            MessageRole,
        )
        from apps.projects.models import (
            Archetype, Project, SetupPath, Specialization,
        )

        a = Project.objects.create(
            user=self.user, name='ProjA',
            archetype=Archetype.STARTUP_SENIOR,
            specialization=Specialization.FULLSTACK,
            setup_path=SetupPath.NEW,
        )
        b = Project.objects.create(
            user=self.user, name='ProjB',
            archetype=Archetype.STARTUP_SENIOR,
            specialization=Specialization.FULLSTACK,
            setup_path=SetupPath.NEW,
        )
        # Unread DM with the EM — on Project B.
        convo = Conversation.objects.create(
            kind=ConversationKind.ONE_TO_ONE, project=b,
        )
        ConversationParticipant.objects.create(conversation=convo, user=self.user)
        ConversationParticipant.objects.create(
            conversation=convo, agent_slug='adaeze',
        )
        run = AgentRun.objects.create(conversation=convo, agent_slug='adaeze')
        Message.objects.create(
            conversation=convo, role=MessageRole.ASSISTANT,
            content_blocks=[{'type': 'text', 'text': 'hi'}],
            produced_by_run=run,
        )

        # Scoped to Project A — no DM there, must be False.
        r = self.client.get(f'/api/ai/agents/?project_id={a.id}')
        em_a = next(x for x in r.data if x['slug'] == 'adaeze')
        self.assertFalse(em_a['has_unread'])
        self.assertIsNone(em_a['latest_message'])

        # Scoped to Project B — has the unread DM, must be True.
        r = self.client.get(f'/api/ai/agents/?project_id={b.id}')
        em_b = next(x for x in r.data if x['slug'] == 'adaeze')
        self.assertTrue(em_b['has_unread'])
        self.assertIsNotNone(em_b['latest_message'])

        # No project_id — no DM leaks across projects. This is the
        # regression guard: a workspace-wide fallback used to return
        # the Project B DM here, so a member on Project A (or a
        # ex-member of Project B) saw a message that wasn't scoped
        # to what they were looking at.
        r = self.client.get('/api/ai/agents/')
        em_ws = next(x for x in r.data if x['slug'] == 'adaeze')
        self.assertFalse(em_ws['has_unread'])
        self.assertIsNone(em_ws['latest_message'])

    def test_should_tolerate_bad_project_id_shape(self) -> None:
        """A non-UUID `project_id` is treated as "no match" rather than
        leaking a 500 — the FE may pass whatever's in the URL."""
        r = self.client.get('/api/ai/agents/?project_id=not-a-uuid')
        self.assertEqual(r.status_code, 200)
        em = next(x for x in r.data if x['slug'] == 'adaeze')
        self.assertFalse(em['has_unread'])
        self.assertIsNone(em['latest_message'])

    def test_should_include_latest_message_from_user_dm(self) -> None:
        from apps.ai.models import (
            AgentRun,
            Conversation,
            ConversationKind,
            ConversationParticipant,
            Message,
            MessageRole,
        )
        from apps.projects.models import (
            Archetype, Project, SetupPath, Specialization,
        )

        project = Project.objects.create(
            user=self.user, name='Atlas',
            archetype=Archetype.STARTUP_SENIOR,
            specialization=Specialization.FULLSTACK,
            setup_path=SetupPath.NEW,
        )
        convo = Conversation.objects.create(
            kind=ConversationKind.ONE_TO_ONE, project=project,
        )
        ConversationParticipant.objects.create(
            conversation=convo, user=self.user,
        )
        run = AgentRun.objects.create(conversation=convo, agent_slug='adaeze')
        Message.objects.create(
            conversation=convo,
            role=MessageRole.USER,
            content_blocks=[{'type': 'text', 'text': 'hi'}],
            sender_user=self.user,
        )
        Message.objects.create(
            conversation=convo,
            role=MessageRole.ASSISTANT,
            content_blocks=[{'type': 'text', 'text': 'glad you reached out'}],
            produced_by_run=run,
        )
        response = self.client.get(f'/api/ai/agents/?project_id={project.id}')
        em = next(a for a in response.data if a['slug'] == 'adaeze')
        self.assertIsNotNone(em['latest_message'])
        self.assertEqual(em['latest_message']['role'], 'assistant')
        self.assertEqual(
            em['latest_message']['content_blocks'][0]['text'],
            'glad you reached out',
        )

    def test_latest_message_should_be_from_agent_not_user_reply(self) -> None:
        """The card is titled "From your EM" — so the preview should be
        Adaeze's last line, not the apprentice's own reply staring back
        at them. If the newest message in the DM is the user's own,
        skip past it to Adaeze's last."""
        from apps.ai.models import (
            AgentRun,
            Conversation,
            ConversationKind,
            ConversationParticipant,
            Message,
            MessageRole,
        )
        from apps.projects.models import (
            Archetype, Project, SetupPath, Specialization,
        )

        project = Project.objects.create(
            user=self.user, name='Bravo',
            archetype=Archetype.STARTUP_SENIOR,
            specialization=Specialization.FULLSTACK,
            setup_path=SetupPath.NEW,
        )
        convo = Conversation.objects.create(
            kind=ConversationKind.ONE_TO_ONE, project=project,
        )
        ConversationParticipant.objects.create(
            conversation=convo, user=self.user,
        )
        run = AgentRun.objects.create(conversation=convo, agent_slug='adaeze')
        Message.objects.create(
            conversation=convo,
            role=MessageRole.ASSISTANT,
            content_blocks=[{'type': 'text', 'text': "here's a nudge"}],
            produced_by_run=run,
        )
        Message.objects.create(
            conversation=convo,
            role=MessageRole.USER,
            content_blocks=[{'type': 'text', 'text': 'thanks!'}],
            sender_user=self.user,
        )
        response = self.client.get(f'/api/ai/agents/?project_id={project.id}')
        em = next(a for a in response.data if a['slug'] == 'adaeze')
        self.assertEqual(em['latest_message']['role'], 'assistant')
        self.assertEqual(
            em['latest_message']['content_blocks'][0]['text'],
            "here's a nudge",
        )

    def test_latest_message_should_not_leak_across_users(self) -> None:
        """Another user's DM with this agent must not show up."""
        from apps.ai.models import (
            AgentRun,
            Conversation,
            ConversationKind,
            ConversationParticipant,
            Message,
            MessageRole,
        )
        other = CustomUser.objects.create_user(
            email='other@example.com', password='hunter22',
        )
        convo = Conversation.objects.create(kind=ConversationKind.ONE_TO_ONE)
        ConversationParticipant.objects.create(conversation=convo, user=other)
        AgentRun.objects.create(conversation=convo, agent_slug='adaeze')
        Message.objects.create(
            conversation=convo,
            role=MessageRole.USER,
            content_blocks=[{'type': 'text', 'text': 'private'}],
            sender_user=other,
        )
        response = self.client.get('/api/ai/agents/')
        em = next(a for a in response.data if a['slug'] == 'adaeze')
        self.assertIsNone(em['latest_message'])

    def test_should_require_authentication(self) -> None:
        self.client.force_authenticate(user=None)
        response = self.client.get('/api/ai/agents/')
        self.assertEqual(response.status_code, 401)


class AgentRetrieveEndpointTests(StandInTeam, APITestCase):
    def setUp(self) -> None:
        self.user = CustomUser.objects.create_user(
            email='apprentice@example.com',
            password='hunter22',
            first_name='Apprentice',
        )
        self.client: APIClient
        self.client.force_authenticate(user=self.user)

    def test_should_return_a_single_agent_by_slug(self) -> None:
        response = self.client.get('/api/ai/agents/mei/')
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data['slug'], 'mei')
        self.assertEqual(response.data['name'], 'Mei')
        self.assertEqual(response.data['role'], 'Product Designer')

    def test_should_return_devops_persona(self) -> None:
        response = self.client.get('/api/ai/agents/yusuf/')
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data['name'], 'Yusuf')
        self.assertEqual(response.data['role'], 'DevOps Engineer')

    def test_should_404_for_unknown_slug(self) -> None:
        response = self.client.get('/api/ai/agents/unknown/')
        self.assertEqual(response.status_code, 404)

    def test_should_require_authentication(self) -> None:
        self.client.force_authenticate(user=None)
        response = self.client.get('/api/ai/agents/adaeze/')
        self.assertEqual(response.status_code, 401)

    def test_should_serialize_avatar_url_from_slug_convention(self) -> None:
        """Avatar URL is derived from the agent's slug, not stored on
        the persona. The serializer should return an absolute URL
        pointing at `/static/agents/512/<slug>.webp`."""
        response = self.client.get('/api/ai/agents/adaeze/')
        self.assertEqual(response.status_code, 200)
        url = response.data['avatar_url']
        # Scheme depends on SITE_URL — http://localhost in dev,
        # https://... in CI / prod. Assert "absolute" not "http".
        self.assertTrue(
            url.startswith(('http://', 'https://')),
            msg=f'expected absolute URL, got: {url!r}',
        )
        self.assertIn('/static/agents/512/adaeze.webp', url, msg=f'got: {url!r}')


class AgentByRoleEndpointTests(StandInTeam, APITestCase):
    def setUp(self) -> None:
        self.user = CustomUser.objects.create_user(
            email='apprentice@example.com',
            password='hunter22',
            first_name='Apprentice',
        )
        self.client: APIClient
        self.client.force_authenticate(user=self.user)

    def test_should_resolve_engineering_manager(self) -> None:
        response = self.client.get('/api/ai/agents/by-role/em/')
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data['slug'], 'adaeze')
        self.assertEqual(response.data['role'], 'Engineering Manager')

    def test_should_resolve_tech_lead(self) -> None:
        response = self.client.get('/api/ai/agents/by-role/tl/')
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data['slug'], 'maya')

    def test_should_resolve_product_manager(self) -> None:
        response = self.client.get('/api/ai/agents/by-role/pm/')
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data['slug'], 'naledi')

    def test_should_404_for_unknown_role(self) -> None:
        response = self.client.get('/api/ai/agents/by-role/cto/')
        self.assertEqual(response.status_code, 404)

    def test_should_require_authentication(self) -> None:
        self.client.force_authenticate(user=None)
        response = self.client.get('/api/ai/agents/by-role/em/')
        self.assertEqual(response.status_code, 401)
