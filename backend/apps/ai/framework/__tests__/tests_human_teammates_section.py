"""`HumanTeammatesSection` — agents learn who else is on a shared
project, while solo-project prompts stay unchanged.

The section lists every active member except the acting user, carries
each teammate's own archetype/focus + user_id, and renders nothing
when the caller is the only member. A representative agent
(`StudioAgent`) confirms the block reaches the full system prompt only on
multi-member projects.
"""

from __future__ import annotations

from django.test import TestCase
from django.utils import timezone

from apps.projects.models import (
    Archetype,
    Project,
    ProjectMembership,
    SetupPath,
    Specialization,
)
from apps.users.models import CustomUser

from studio.agent import StudioAgent
from apps.ai.framework.context import AgentContext
from apps.ai.framework.prompt_sections import HumanTeammatesSection


def _user(email: str, first: str) -> CustomUser:
    return CustomUser.objects.create_user(
        email=email, password='x', first_name=first,
    )


def _project(owner: CustomUser) -> Project:
    return Project.objects.create(
        user=owner, name='Lendkit',
        archetype=Archetype.STARTUP_SENIOR,
        specialization=Specialization.FULLSTACK,
        setup_path=SetupPath.NEW,
    )


def _ctx(user: CustomUser, project: Project) -> AgentContext:
    from apps.ai.models import AgentRun, Conversation, ConversationKind

    convo = Conversation.objects.create(
        kind=ConversationKind.ONE_TO_ONE, project=project,
    )
    run = AgentRun.objects.create(conversation=convo, agent_slug='agent')
    return AgentContext(
        user=user, project=project, conversation=convo, run=run,
    )


class HumanTeammatesSectionTests(TestCase):
    def setUp(self) -> None:
        self.owner = _user('owner@x.io', 'Ada')
        self.member = _user('member@x.io', 'Kai')
        self.project = _project(self.owner)

    def test_should_render_nothing_on_a_solo_project(self) -> None:
        out = HumanTeammatesSection().render(_ctx(self.owner, self.project))
        self.assertEqual(out, '')

    def test_should_list_the_teammate_from_the_owner_perspective(self) -> None:
        ProjectMembership.objects.create(
            project=self.project, user=self.member,
            archetype=Archetype.CRAFT_SENIOR,
            specialization=Specialization.BACKEND,
            onboarding_completed_at=timezone.now(),
        )
        out = HumanTeammatesSection().render(_ctx(self.owner, self.project))
        self.assertIn('HUMAN TEAMMATES ON THIS PROJECT', out)
        self.assertIn('Kai (member)', out)
        self.assertIn('Craft Senior', out)
        self.assertIn('Backend', out)
        self.assertIn(f'user_id `{self.member.pk}`', out)
        # The acting user is not listed among the teammates.
        self.assertNotIn('Ada (', out)

    def test_should_show_owner_role_from_the_member_perspective(self) -> None:
        ProjectMembership.objects.create(
            project=self.project, user=self.member,
            onboarding_completed_at=timezone.now(),
        )
        out = HumanTeammatesSection().render(_ctx(self.member, self.project))
        self.assertIn('Ada (owner)', out)
        self.assertNotIn('Kai (', out)

    def test_should_flag_a_member_still_onboarding(self) -> None:
        ProjectMembership.objects.create(
            project=self.project, user=self.member,
        )
        out = HumanTeammatesSection().render(_ctx(self.owner, self.project))
        self.assertIn('still onboarding', out)

    def test_should_exclude_removed_members(self) -> None:
        ProjectMembership.objects.create(
            project=self.project, user=self.member,
            removed_at=timezone.now(),
        )
        out = HumanTeammatesSection().render(_ctx(self.owner, self.project))
        self.assertEqual(out, '')


class TeammatesInFullPromptTests(TestCase):
    def setUp(self) -> None:
        self.owner = _user('owner@x.io', 'Ada')
        self.member = _user('member@x.io', 'Kai')
        self.project = _project(self.owner)

    def test_should_include_teammate_block_on_multi_member_project(self) -> None:
        ProjectMembership.objects.create(
            project=self.project, user=self.member,
            onboarding_completed_at=timezone.now(),
        )
        prompt = StudioAgent().build_system_prompt(_ctx(self.owner, self.project))
        self.assertIn('HUMAN TEAMMATES ON THIS PROJECT', prompt)
        self.assertIn('Kai (member)', prompt)

    def test_should_omit_teammate_block_on_solo_project(self) -> None:
        prompt = StudioAgent().build_system_prompt(_ctx(self.owner, self.project))
        self.assertNotIn('HUMAN TEAMMATES ON THIS PROJECT', prompt)
