"""`DesignPrompt` — what the sidecar is asked."""

from __future__ import annotations

from django.test import SimpleTestCase

from services.developer.claude_code.prompts import DesignPrompt


class DesignPromptTests(SimpleTestCase):
    def test_should_ask_for_the_brief_as_a_screen_of_this_app(self) -> None:
        prompt = DesignPrompt.build('the settings page')

        self.assertIn('the settings page', prompt)
        self.assertIn('find the frontend', prompt.lower())
        self.assertIn('data-theme="dark"', prompt)

    def test_should_tell_the_sandbox_contract(self) -> None:
        """A document that breaks it renders blank rather than
        erroring, so the prompt is the only place to learn it — and it
        is the validator's own list, not a paraphrase."""
        from apps.ai.framework.canvas import SANDBOX_RULES

        prompt = DesignPrompt.build('x' * 8)

        for rule in SANDBOX_RULES:
            self.assertIn(rule, prompt)

    def test_should_carry_the_reason_only_on_a_retry(self) -> None:
        self.assertNotIn('previous attempt', DesignPrompt.build('a page'))
        self.assertIn(
            'inline it',
            DesignPrompt.build('a page', retry_reason='inline it'),
        )
