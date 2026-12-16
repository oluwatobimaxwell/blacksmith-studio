"""Tests for `VoiceFloor` — the non-negotiable behaviour rules every
voice agent gets. The class is pure prompt content; the test asserts
key sections appear so a future refactor that drops one fails loudly."""

from __future__ import annotations

from django.test import SimpleTestCase

from apps.ai.framework.voice_floor import VoiceFloor


class VoiceFloorRenderTests(SimpleTestCase):
    def test_preamble_anchors_persona_above_floor_rules(self) -> None:
        rendered = VoiceFloor(role='Engineering Manager').render()
        # Persona comes first; floor explicitly says it doesn't
        # override the persona. Keep the wording stable so prompts
        # below this block read consistently.
        self.assertIn('persona above', rendered)

    def test_includes_tool_use_signalling_block(self) -> None:
        # Voice has no typing indicator; tool calls feel like dead air
        # if the agent doesn't verbalise first. The "USING TOOLS"
        # section tells every agent to say one short thing before
        # calling a tool. If this assertion fails we're back to the
        # "is it broken?" UX during read_project / search_files / etc.
        rendered = VoiceFloor(role='Senior Backend Engineer').render()
        self.assertIn('USING TOOLS', rendered)
        # Anchors a concrete example so the model has a template, not
        # just an abstract instruction.
        self.assertIn('one sec', rendered)
        # And the anti-pattern is named — agents shouldn't announce
        # the tool name, just signal they're working.
        self.assertIn('not announce', rendered.lower())
        self.assertIn('tool name', rendered.lower())

    def test_role_placeholder_substitutes_into_honesty_example(self) -> None:
        rendered = VoiceFloor(role='Product Manager').render()
        # The honesty block names the role explicitly so when the agent
        # is asked "are you human?" the answer reads naturally.
        self.assertIn('Product Manager', rendered)

    def test_includes_focus_block(self) -> None:
        # `_FOCUS` is the durable fix for voice-mode drift — agents were
        # chaining questions and pivoting topics because the "one
        # question at a time" rule was buried as a single sentence in
        # `default_voice_role_prompt` and EM's guideline block. Moving
        # it here (structural weight equal to HONESTY / MANNER) means
        # every voice agent inherits the rule. A future refactor that
        # drops the block should fail loudly.
        rendered = VoiceFloor(role='Engineering Manager').render()
        self.assertIn('FOCUS', rendered)
        self.assertIn('ONE question per turn', rendered)
        # Anti-patterns named so the model has concrete shapes to
        # avoid, not just an abstract "be focused".
        self.assertIn('and also', rendered)
        self.assertIn('Never chain', rendered)

    def test_focus_block_precedes_softer_rails(self) -> None:
        # Ordering matters — the earlier a block sits, the more weight
        # the model puts on it. FOCUS must come before the emotion /
        # wellbeing / open-close blocks so drift-prevention wins over
        # softer manners when the model's under time pressure.
        rendered = VoiceFloor(role='Tech Lead').render()
        self.assertLess(
            rendered.index('FOCUS'), rendered.index('EMOTION'),
        )
        self.assertLess(
            rendered.index('FOCUS'), rendered.index('WELLBEING'),
        )
        self.assertLess(
            rendered.index('FOCUS'), rendered.index('OPENING AND CLOSING'),
        )

    def test_includes_agenda_block(self) -> None:
        # `_AGENDA` is FOCUS's across-turn twin: FOCUS keeps a single
        # turn tight, AGENDA keeps the call as a whole on rails. The
        # motivating drift pattern is "agent mines a follow-up from
        # the user's answer instead of returning to the agenda item".
        # A future refactor that drops the block should fail loudly.
        rendered = VoiceFloor(role='Engineering Manager').render()
        self.assertIn('AGENDA', rendered)
        # Explicit anti-loop rule — the concrete anti-pattern named.
        self.assertIn('mine new questions', rendered)
        # Anchors to the chat interview's discipline so the model
        # has a reference frame for what "on rails" looks like.
        self.assertIn('chat version', rendered.lower())

    def test_agenda_block_sits_next_to_focus(self) -> None:
        # FOCUS and AGENDA pair — one covers within-turn discipline,
        # the other covers across-turn discipline. They should render
        # adjacent so a reader (human or model) sees them as one
        # anti-drift rail, not two disconnected rules. AGENDA
        # immediately follows FOCUS.
        rendered = VoiceFloor(role='Product Manager').render()
        focus_i = rendered.index('FOCUS')
        agenda_i = rendered.index('AGENDA')
        turn_taking_i = rendered.index('TURN-TAKING')
        self.assertLess(focus_i, agenda_i)
        self.assertLess(agenda_i, turn_taking_i)
