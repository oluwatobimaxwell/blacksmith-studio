"""The block that tells a teammate its chat has a Code side, and that `start_code_session` turns the panel to it."""

from __future__ import annotations

from django.test import TestCase

from apps.projects.models import Archetype, Project, ProjectMode, SetupPath, Specialization
from apps.users.models import CustomUser

from apps.ai.models import Conversation, ConversationKind
from apps.ai.framework.context import AgentContext
from apps.ai.framework.prompt_sections import StudioModesSection


class StudioModesSectionTests(TestCase):
    def setUp(self) -> None:
        self.user = CustomUser.objects.create_user(email='ada@example.com', password='x', first_name='Ada')
        self.project = Project.objects.create(
            user=self.user, name='Atlas', archetype=Archetype.STARTUP_SENIOR, specialization=Specialization.FULLSTACK,
            setup_path=SetupPath.NEW, mode=ProjectMode.PROFESSIONAL, repo_full_name='acme/atlas',
        )
        self.convo = Conversation.objects.create(project=self.project, kind=ConversationKind.ONE_TO_ONE)

    def _render(self) -> str:
        return StudioModesSection().render(AgentContext(user=self.user, project=self.project, conversation=self.convo))

    def test_should_tell_the_teammate_to_switch_to_code_by_handing_the_work_over(self) -> None:
        rendered = self._render()

        self.assertIn('CHAT AND CODE', rendered)
        self.assertIn('`start_code_session`', rendered)
        self.assertIn('Ada asks to switch to Code', rendered)

    def test_should_say_nothing_where_there_is_no_repository_to_hand_work_to(self) -> None:
        self.project.repo_full_name = ''
        self.project.save(update_fields=['repo_full_name'])

        self.assertEqual(self._render(), '')

    def test_should_say_nothing_where_the_person_cannot_direct_the_agents(self) -> None:
        self.project.mode = ProjectMode.APPRENTICESHIP
        self.project.save(update_fields=['mode'])

        self.assertEqual(self._render(), '')
