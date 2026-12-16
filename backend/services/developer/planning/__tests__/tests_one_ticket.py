"""One ticket from the checkout: the anchor, the config, and what the
planner does differently under it. What is tested is the difference —
not the blocks it shares with a sprint."""

from __future__ import annotations

from pathlib import Path
from unittest.mock import patch

from django.test import SimpleTestCase

from services.developer.planning import (
    AskAnchor,
    ExistingTicket,
    Member,
    PlanConfig,
    SprintPlanner,
    Team,
)
from services.developer.planning.prompts import PlanPrompt

CWD = Path('/workspace/a')
RULES = 'You are a senior Product Manager.'
SAM = Member(handle='2', name='Sam', role='fullstack', level=1)


def _task(**over) -> dict:
    return {
        'title': 'Merchants can export their listings',
        'description': '## Context\n\nA full brief.',
        'domain': 'backend',
        **over,
    }


class AskAnchorTests(SimpleTestCase):
    def test_should_never_ask_for_a_brief(self) -> None:
        self.assertFalse(AskAnchor('Export listings').writes_brief)

    def test_should_carry_the_ask_the_context_and_the_brief(self) -> None:
        rendered = AskAnchor(
            'Export listings as CSV',
            brief='## Why this sprint\n\nMerchants need reports.',
            context='Sam: our accountant keeps asking for a spreadsheet.',
        ).render()

        self.assertIn('Export listings as CSV', rendered)
        self.assertIn('keeps asking for a spreadsheet', rendered)
        self.assertIn('Merchants need reports.', rendered)
        self.assertIn('may not contradict it', rendered)

    def test_should_say_what_to_do_when_it_is_really_two(self) -> None:
        rendered = AskAnchor('Export listings').render()

        self.assertIn('One ticket.', rendered)
        self.assertIn('name the second in Open questions', rendered)


class OneTicketConfigTests(SimpleTestCase):
    def test_should_size_one_ticket_below_a_sprint(self) -> None:
        one, sprint = PlanConfig.one_ticket(), PlanConfig()

        self.assertTrue(one.is_one_ticket)
        self.assertFalse(sprint.is_one_ticket)
        self.assertLess(one.turns, sprint.turns)
        self.assertEqual(one.task_count(), 'exactly 1')


class OneTicketPromptTests(SimpleTestCase):
    def _prompt(self) -> str:
        return PlanPrompt(
            anchor=AskAnchor('Export listings'),
            ticket_rules=RULES,
            config=PlanConfig.one_ticket(),
        ).build()

    def test_should_open_as_one_ticket_not_a_sprint(self) -> None:
        prompt = self._prompt()

        self.assertIn('writing one ticket', prompt)
        self.assertNotIn('planning the next sprint', prompt)

    def test_should_ask_for_exactly_one_and_still_for_evidence(self) -> None:
        """Adjacent literals concatenate before a conditional runs; an
        unbracketed branch once swallowed the evidence line here."""
        prompt = self._prompt()

        self.assertIn('`tasks`: exactly one', prompt)
        self.assertIn('`evidence`', prompt)
        self.assertNotIn('in the order they should be done', prompt)


class OneTicketRunTests(SimpleTestCase):
    def setUp(self) -> None:
        self.planner = SprintPlanner(
            cwd=CWD, ticket_rules=RULES, config=PlanConfig.one_ticket(),
        )

    def _agent(self, answer):
        return patch.object(
            type(self.planner._agent), 'ask_json', return_value=answer,
        )

    def test_should_come_back_with_the_one_ticket(self) -> None:
        with self._agent({'tasks': [_task(assignee='2')], 'evidence': []}):
            outcome = self.planner.run(
                anchor=AskAnchor('Export listings'), team=Team(members=(SAM,)),
            )

        self.assertTrue(outcome.ok)
        self.assertEqual(len(outcome.plan.tasks), 1)
        self.assertEqual(outcome.plan.tasks[0].assignee, '2')

    def test_should_hold_the_schema_to_one_and_drop_the_brief(self) -> None:
        with self._agent({'tasks': [_task()], 'evidence': []}) as ask:
            self.planner.run(anchor=AskAnchor('Export listings'))

        schema = ask.call_args.kwargs['schema']
        self.assertEqual(schema['properties']['tasks']['minItems'], 1)
        self.assertEqual(schema['properties']['tasks']['maxItems'], 1)
        self.assertNotIn('brief', schema['properties'])
        self.assertIn('12 steps', ask.call_args.kwargs['prompt'])

    def test_should_blank_a_brief_the_model_wrote_anyway(self) -> None:
        """A single ticket ladders up to the sprint's brief; it never
        replaces it, whatever came back."""
        with self._agent({'tasks': [_task()], 'evidence': [], 'goal': 'G', 'brief': 'B'}):
            outcome = self.planner.run(anchor=AskAnchor('Export listings'))

        self.assertTrue(outcome.ok)
        self.assertFalse(outcome.plan.writes_brief)

    def test_should_refuse_more_than_one_however_it_arrived(self) -> None:
        with self._agent({'tasks': [_task(), _task(title='Two')], 'evidence': []}):
            outcome = self.planner.run(anchor=AskAnchor('Export listings'))

        self.assertFalse(outcome.ok)
        self.assertIn('more tickets than were asked for', outcome.reason)

    def test_should_tell_the_agent_what_is_already_on_the_sprint(self) -> None:
        with self._agent({'tasks': [_task()], 'evidence': []}) as ask:
            self.planner.run(
                anchor=AskAnchor('Export listings'),
                existing=(ExistingTicket('PC-001', 'Import listings', 'todo', 'Sam'),),
            )

        self.assertIn('PC-001 [todo] Import listings (Sam)', ask.call_args.kwargs['prompt'])
