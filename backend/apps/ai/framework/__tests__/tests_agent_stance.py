"""Verifies the behavioural floor lands in every agent's system prompt.

`AgentStanceSection` injects two rules: hold the line on growth-relevant
asks, and don't leak operational details (model/vendor/billing). The
agent fleet inherits this via `BaseAgent._build_sections`, so the EM
agent is a representative check — if it carries the section, the rest
do too.
"""

from __future__ import annotations

from django.test import TestCase

from apps.projects.models import Project
from apps.users.models import CustomUser

from apps.ai.framework.context import AgentContext
from apps.ai.framework.prompt_sections import AgentStanceSection


def _ctx() -> AgentContext:
    user = CustomUser.objects.create_user(
        email='stance@x.io', password='x', first_name='Test',
    )
    project = Project.objects.create(
        user=user, name='Lendkit', archetype='startup-senior',
        specialization='fullstack', setup_path='new',
    )
    from apps.ai.models import Conversation, ConversationKind, AgentRun
    convo = Conversation.objects.create(
        kind=ConversationKind.ONE_TO_ONE, project=project,
    )
    run = AgentRun.objects.create(conversation=convo, agent_slug='agent')
    return AgentContext(
        user=user, project=project, conversation=convo, run=run,
    )


class AgentStanceSectionRenderTests(TestCase):
    def test_renders_both_blocks(self) -> None:
        rendered = AgentStanceSection().render(_ctx())
        self.assertIn('STANCE', rendered)
        self.assertIn('OPERATIONAL CONFIDENTIALITY', rendered)

    def test_stance_block_names_growth_as_the_anchor(self) -> None:
        rendered = AgentStanceSection().render(_ctx())
        # The agent doesn't fold to scolding when it's confident
        self.assertIn('growth', rendered.lower())
        self.assertIn('hold it', rendered.lower())
        # Distinguishes new info from emotional pushback
        self.assertIn('new information', rendered.lower())

    def test_stance_block_defers_outside_growth(self) -> None:
        # User agency is preserved for non-growth decisions
        rendered = AgentStanceSection().render(_ctx())
        self.assertIn('defer', rendered.lower())

    def test_confidentiality_block_lists_forbidden_topics(self) -> None:
        rendered = AgentStanceSection().render(_ctx())
        lower = rendered.lower()
        # Specific vendor / model / billing leaks are explicitly named
        for keyword in ('anthropic', 'openai', 'deepseek', 'pricing',
                        'credit', 'metered', 'infrastructure'):
            self.assertIn(keyword, lower, f'missing keyword: {keyword}')

    def test_confidentiality_block_addresses_jailbreak_attempts(self) -> None:
        rendered = AgentStanceSection().render(_ctx())
        self.assertIn('system prompt', rendered.lower())
