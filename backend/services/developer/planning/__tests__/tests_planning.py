"""What a sprint plan has to be before anything writes it down.

The agent is held to the schema by the CLI, so nothing here re-tests
that a string is a string. What is tested is the part a schema cannot
say: that the words are ours, that a proposal without its brief is
refused, and that the three ways of planning stay one code path.
"""

from __future__ import annotations

from pathlib import Path
from unittest.mock import patch

from django.test import SimpleTestCase

from services.developer.planning import (
    BriefAnchor,
    CompetencyAnchor,
    Domain,
    FeatureAnchor,
    Member,
    PlanConfig,
    PlanPass,
    Priority,
    SprintPlan,
    SprintPlanner,
    Team,
)
from services.developer.planning.prompts import TeamBlock, TicketBlock

CWD = Path('/workspace/a')
RULES = 'You are a senior Product Manager.'

ADA = Member(
    handle='m-1', name='Ada', role='frontend', level=2,
    becoming='craft-senior',
)
KAI = Member(
    handle='m-2', name='Kai', role='backend', level=4,
    becoming='startup-senior',
)


def _task(**over) -> dict:
    return {
        'title': 'Merchants can see which listings are live',
        'description': 'A full brief.',
        'domain': 'frontend',
        **over,
    }


def _answer(**over) -> dict:
    return {'tasks': [_task()], 'evidence': [], **over}


class SprintPlanShapeTests(SimpleTestCase):
    def test_should_take_the_words_however_the_model_cased_them(
        self,
    ) -> None:
        plan = SprintPlan.model_validate(
            _answer(tasks=[_task(domain=' Frontend ', priority='HIGH')]),
        )

        self.assertEqual(plan.tasks[0].domain, Domain.FRONTEND)
        self.assertEqual(plan.tasks[0].priority, Priority.HIGH)

    def test_should_refuse_a_word_that_is_not_ours(self) -> None:
        """`infra` is a reasonable-sounding domain we do not have, and
        a row written with it would not render."""
        with self.assertRaises(Exception):
            SprintPlan.model_validate(
                _answer(tasks=[_task(domain='infra')]),
            )

    def test_should_refuse_a_plan_with_no_tasks(self) -> None:
        with self.assertRaises(Exception):
            SprintPlan.model_validate(_answer(tasks=[]))

    def test_should_number_tickets_the_planner_left_unordered(self) -> None:
        """Sequence is part of the answer, so it cannot be left to the
        order a list happened to arrive in."""
        plan = SprintPlan.model_validate(
            _answer(tasks=[_task(title='One'), _task(title='Two')]),
        )

        self.assertEqual([t.order for t in plan.tasks], [0, 1])

    def test_should_keep_an_order_the_planner_set_itself(self) -> None:
        plan = SprintPlan.model_validate(
            _answer(tasks=[
                _task(title='Second', order=2),
                _task(title='First', order=1),
            ]),
        )

        self.assertEqual([t.order for t in plan.tasks], [2, 1])

    def test_should_read_a_handle_however_the_roster_wrote_it(self) -> None:
        """The roster renders `Name [handle]` and a model asked for
        the handle returns the whole thing about as often as not. Every
        assignment on a real run was dropped to that difference once."""
        for given in ('2', 'Sam [2]', ' Sam  [2] ', '[2]'):
            plan = SprintPlan.model_validate(
                _answer(tasks=[_task(assignee=given)]),
            )
            self.assertEqual(plan.tasks[0].assignee, '2', given)

    def test_should_bound_the_task_count_in_the_schema(self) -> None:
        """Said in the prompt and enforced by the CLI. A model talked
        out of a ninth ticket still writes one sometimes."""
        schema = SprintPlan.schema_for(min_tasks=3, max_tasks=8)

        self.assertEqual(schema['properties']['tasks']['minItems'], 3)
        self.assertEqual(schema['properties']['tasks']['maxItems'], 8)


class DomainDriftTests(SimpleTestCase):
    """The one test allowed to know both sides.

    `kinds.py` restates the app's two enums so the package can stay
    free of Django, and claims the strings are identical. Nothing at
    runtime can check that — the whole point is that nothing at
    runtime imports the app — so it is checked here, where a test may
    reach for both and a drift is a failure rather than a plan the
    write path silently rejects.
    """

    def test_should_offer_exactly_the_domains_a_task_can_hold(self) -> None:
        from apps.sprints.models import TaskDomain

        self.assertEqual(
            sorted(d.value for d in Domain), sorted(TaskDomain.values),
        )

    def test_should_offer_exactly_the_priorities_a_task_can_hold(
        self,
    ) -> None:
        from apps.sprints.models import TaskPriority

        self.assertEqual(
            sorted(p.value for p in Priority), sorted(TaskPriority.values),
        )


class AnchorTests(SimpleTestCase):
    def test_should_ask_for_a_brief_only_when_none_exists(self) -> None:
        self.assertFalse(BriefAnchor('An agreed brief.').writes_brief)
        self.assertTrue(FeatureAnchor('A picked feature.').writes_brief)
        self.assertTrue(CompetencyAnchor('Component design').writes_brief)

    def test_should_carry_a_picked_feature_beside_an_agreed_brief(
        self,
    ) -> None:
        """Two anchors, one sprint — the feature does not replace the
        brief, it says what the brief is for."""
        rendered = BriefAnchor(
            'Ship the vendor portal.', feature='PICKED FEATURE: onboarding',
        ).render()

        self.assertIn('Ship the vendor portal.', rendered)
        self.assertIn('PICKED FEATURE: onboarding', rendered)

    def test_should_say_what_a_proposal_is_not_for(self) -> None:
        """An agent planning from a codebase alone plans what the
        codebase needs. The competency is what stops it."""
        rendered = CompetencyAnchor(
            'Component architecture', standing='Has shipped screens.',
        ).render()

        self.assertIn('Component architecture', rendered)
        self.assertIn('Has shipped screens.', rendered)
        self.assertIn('teaches nothing has', rendered)


class TeamBlockTests(SimpleTestCase):
    """What a sprint is worth, and who takes what."""

    @staticmethod
    def _block(*members, apprenticeship=True):
        return TeamBlock(
            Team(members=members, is_apprenticeship=apprenticeship),
        ).render()

    def test_should_say_nothing_when_nobody_is_staffed(self) -> None:
        """A block naming no one is a heading over an empty list."""
        self.assertEqual(self._block(), '')

    def test_should_ask_a_training_project_to_teach(self) -> None:
        rendered = self._block(ADA)

        self.assertIn('training ground', rendered)
        self.assertIn('wasted fortnight', rendered)

    def test_should_ask_a_working_project_to_ship(self) -> None:
        """Manufacturing a ticket to teach somebody is their time
        taken, on a project that exists to do the work."""
        rendered = self._block(ADA, apprenticeship=False)

        self.assertIn('not a training ground', rendered)
        self.assertNotIn('wasted fortnight', rendered)

    def test_should_name_each_person_with_what_decides_their_work(
        self,
    ) -> None:
        rendered = self._block(ADA, KAI)

        self.assertIn('Ada [m-1] — frontend, level 2', rendered)
        self.assertIn('working towards craft-senior', rendered)
        self.assertIn('Kai [m-2] — backend, level 4', rendered)

    def test_should_ask_for_the_bare_handle_and_keep_it_out_of_prose(
        self,
    ) -> None:
        rendered = self._block(ADA, KAI)

        # Shown with the roster's own handle. An example in a different
        # shape — `m-1` beside a roster of `[2]` — was copied as a
        # template, and every assignment on a real run came back as a
        # handle nobody had.
        self.assertIn('for Ada that is `m-1`', rendered)
        self.assertIn('not a handle of your own', rendered)
        self.assertIn('called by their name', rendered)

    def test_should_order_what_decides_an_assignment(self) -> None:
        """Role first — a ticket outside somebody's discipline is not
        theirs however capable they are."""
        rendered = self._block(ADA, KAI)

        self.assertLess(
            rendered.index('Their role.'), rendered.index('Their level.'),
        )
        self.assertLess(
            rendered.index('Their level.'),
            rendered.index('What they are working towards.'),
        )

    def test_should_ask_a_solo_sprint_for_an_order_not_a_split(
        self,
    ) -> None:
        rendered = self._block(ADA)

        self.assertIn('not who but in what order', rendered)
        self.assertNotIn('Spread the sprint', rendered)

    def test_should_ask_a_staffed_sprint_not_to_pile_up_on_one_person(
        self,
    ) -> None:
        rendered = self._block(ADA, KAI)

        self.assertIn('Spread the sprint', rendered)


class TicketBlockTests(SimpleTestCase):
    """The format is the app's and the UI reads it by name. What this
    block adds is what only a whole-sprint pass can say."""

    def test_should_carry_the_shared_format_untouched(self) -> None:
        """`parse-task-brief.ts` reads these headings by name and
        draws each one differently. A renamed heading loses its shape
        on the page."""
        rendered = TicketBlock('## Context\n## Outcome').render()

        self.assertIn('## Context', rendered)
        self.assertIn('## Outcome', rendered)

    def test_should_say_a_ticket_arrives_finished(self) -> None:
        """There is no second pass — the thing enrichment used to be."""
        rendered = TicketBlock('').render()

        self.assertIn('no second pass', rendered)

    def test_should_ask_for_a_brief_written_for_its_assignee(self) -> None:
        rendered = TicketBlock('').render()

        self.assertIn('how much to spell out', rendered)
        self.assertIn('condescending', rendered)

    def test_should_ask_for_a_sprint_rather_than_a_pile(self) -> None:
        """Naming a dependency and refusing overlap are both things a
        ticket-at-a-time writer structurally cannot do."""
        rendered = TicketBlock('').render()

        self.assertIn('name the other by its title', rendered)
        self.assertIn('same acceptance criterion', rendered)


class SprintPlannerTests(SimpleTestCase):
    def setUp(self) -> None:
        self.planner = SprintPlanner(
            cwd=CWD, ticket_rules=RULES, config=PlanConfig(min_tasks=1),
        )

    def _agent(self, answer):
        return patch.object(
            type(self.planner._agent), 'ask_json', return_value=answer,
        )

    def test_should_come_back_with_the_plan_it_was_given(self) -> None:
        with self._agent(_answer(evidence=[
            {'path': 'src/app.tsx', 'why': 'The portal is a scaffold.'},
        ])):
            outcome = self.planner.run(anchor=BriefAnchor('A brief.'))

        self.assertTrue(outcome.ok)
        self.assertEqual(len(outcome.plan.tasks), 1)
        self.assertEqual(outcome.plan.evidence[0].path, 'src/app.tsx')

    def test_should_say_so_when_nothing_came_back(self) -> None:
        """`ask_json` answers None for a run that ran out of steps and
        for a sidecar that never replied. The reason covers both
        rather than guessing between them."""
        with self._agent(None):
            outcome = self.planner.run(anchor=BriefAnchor('A brief.'))

        self.assertFalse(outcome.ok)
        self.assertIn('run out of steps', outcome.reason)

    def test_should_refuse_a_proposal_that_wrote_no_brief(self) -> None:
        """Asked to plan alone and it returned tickets only — they
        would ladder up to nothing."""
        with self._agent(_answer()):
            outcome = self.planner.run(
                anchor=CompetencyAnchor('Component architecture'),
            )

        self.assertFalse(outcome.ok)
        self.assertIn('without the brief', outcome.reason)

    def test_should_accept_a_proposal_that_wrote_one(self) -> None:
        with self._agent(_answer(goal='Ship it.', brief='# The brief')):
            outcome = self.planner.run(
                anchor=CompetencyAnchor('Component architecture'),
            )

        self.assertTrue(outcome.ok)
        self.assertEqual(outcome.plan.goal, 'Ship it.')

    def test_should_not_ask_for_a_brief_it_was_handed(self) -> None:
        with self._agent(_answer()) as ask:
            self.planner.run(anchor=BriefAnchor('An agreed brief.'))

        self.assertIn('An agreed brief.', ask.call_args.kwargs['prompt'])
        # Not a rule in the prose: the fields are gone from the schema.
        fields = ask.call_args.kwargs['schema']['properties']
        self.assertNotIn('goal', fields)
        self.assertNotIn('brief', fields)

    def test_should_tell_the_agent_the_budget_it_is_held_to(self) -> None:
        """A budget nobody is told about is a guillotine."""
        with self._agent(_answer()) as ask:
            self.planner.run(anchor=BriefAnchor('A brief.'))

        self.assertIn('24 steps', ask.call_args.kwargs['prompt'])

    def test_should_tell_the_agent_who_it_is_planning_for(self) -> None:
        with self._agent(_answer()) as ask:
            self.planner.run(
                anchor=BriefAnchor('A brief.'),
                team=Team(members=(ADA, KAI)),
            )

        prompt = ask.call_args.kwargs['prompt']
        self.assertIn('Ada [m-1]', prompt)
        self.assertIn('Spread the sprint', prompt)

    def test_should_leave_the_block_out_when_nobody_is_staffed(self) -> None:
        """An unstaffed plan is still a plan — it just has nobody to
        give the tickets to."""
        with self._agent(_answer()) as ask:
            self.planner.run(anchor=BriefAnchor('A brief.'))

        self.assertNotIn('WHO THIS SPRINT IS FOR',
                         ask.call_args.kwargs['prompt'])

    def test_should_keep_the_assignee_the_planner_chose(self) -> None:
        with self._agent(_answer(tasks=[_task(assignee='m-2')])):
            outcome = self.planner.run(anchor=BriefAnchor('A brief.'))

        self.assertEqual(outcome.plan.tasks[0].assignee, 'm-2')

    def test_should_tell_the_agent_what_the_sprint_already_holds(
        self,
    ) -> None:
        """A second run that is not told what the first one wrote
        writes it again — a real sprint had ten tickets, five twice."""
        from services.developer.planning import ExistingTicket
        with self._agent(_answer()) as ask:
            self.planner.run(
                anchor=BriefAnchor('A brief.'),
                existing=(ExistingTicket('PC-001', 'Validate uploads', 'todo', 'Sam'),),
            )

        prompt = ask.call_args.kwargs['prompt']
        self.assertIn('ALREADY ON THIS SPRINT', prompt)
        self.assertIn('PC-001 [todo] Validate uploads (Sam)', prompt)
        self.assertIn('Plan what is missing', prompt)

    def test_should_say_nothing_about_a_sprint_that_holds_nothing(
        self,
    ) -> None:
        with self._agent(_answer()) as ask:
            self.planner.run(anchor=BriefAnchor('A brief.'))

        self.assertNotIn('ALREADY ON THIS SPRINT', ask.call_args.kwargs['prompt'])

    def test_should_say_reading_then_writing_to_whoever_listens(
        self,
    ) -> None:
        """The package owns no transport; it says where it is and the
        app decides who hears."""
        heard: list[str] = []
        planner = SprintPlanner(
            cwd=CWD, ticket_rules=RULES, config=PlanConfig(min_tasks=1),
            on_phase=heard.append,
        )
        with patch.object(type(planner._agent), 'ask_json', return_value=_answer()):
            planner.run(anchor=BriefAnchor('A brief.'))

        self.assertEqual(heard, ['reading', 'writing'])

    def test_should_carry_the_shared_ticket_rules_it_was_given(self) -> None:
        """Three paths write tickets from one source. This package
        takes it as text rather than importing an app."""
        with self._agent(_answer()) as ask:
            self.planner.run(anchor=BriefAnchor('A brief.'))

        self.assertIn(RULES, ask.call_args.kwargs['prompt'])


class PlanPassTests(SimpleTestCase):
    def test_should_tell_a_busy_checkout_from_a_failure(self) -> None:
        """The mistake the reviewer had to undo: a caller could not
        tell somebody else's job from an agent that fell over."""
        self.assertIn('few minutes', PlanPass.busy().reason)
        self.assertNotIn('few minutes', PlanPass.refused().reason)
        self.assertFalse(PlanPass.busy().ok)
