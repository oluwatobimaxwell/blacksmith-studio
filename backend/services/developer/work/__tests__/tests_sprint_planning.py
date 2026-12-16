"""`SprintPlanning` — several ways in, one run."""

from __future__ import annotations

from unittest.mock import patch

from django.test import SimpleTestCase

from services.developer.github.manager import RepoUnavailable
from services.developer.planning import AskAnchor, BriefAnchor, CompetencyAnchor, FeatureAnchor, Member, Team
from services.developer.spend import Spend
from services.developer.work.sprint_planning import SprintPlanning
from services.developer.work.__tests__.work_double import FakeCheckout, work_double

ADA = Member(handle='m-1', name='Ada', role='frontend', level=2)
PLANNER = 'services.developer.work.sprint_planning.SprintPlanner'


class PlanningEntryTests(SimpleTestCase):
    """What the entry points must not share is the anchor; what they must
    share is everything after it."""

    def _planning(self, *, won: bool = True, ready_raises: Exception | None = None, spend=None) -> SprintPlanning:
        return SprintPlanning(work_double(
            checkout=FakeCheckout(won=won, ready_raises=ready_raises), spend=spend or (lambda kind: None),
        ))

    def test_should_send_every_entry_point_through_one_run(self) -> None:
        planning = self._planning()
        with patch(PLANNER) as planner:
            planning.from_brief(brief='A brief.', ticket_rules='R')
            planning.from_feature(feature='A feature.', ticket_rules='R')
            planning.from_competency(competency='Design', ticket_rules='R')

        self.assertEqual(planner.return_value.run.call_count, 3)

    def test_should_pick_the_anchor_the_caller_asked_for(self) -> None:
        planning = self._planning()
        with patch(PLANNER) as planner:
            planning.from_brief(brief='A brief.', ticket_rules='R')
            planning.from_feature(feature='A feature.', ticket_rules='R')
            planning.from_competency(competency='Design', ticket_rules='R')

        anchors = [c.kwargs['anchor'] for c in planner.return_value.run.mock_calls if 'anchor' in c.kwargs]
        self.assertIsInstance(anchors[0], BriefAnchor)
        self.assertIsInstance(anchors[1], FeatureAnchor)
        self.assertIsInstance(anchors[2], CompetencyAnchor)

    def test_should_write_one_ticket_through_the_same_planner(self) -> None:
        """Held to one ticket, and billed as a ticket."""
        spends: list[str] = []
        planning = self._planning(spend=spends.append)
        with patch(PLANNER) as planner:
            planning.one_ticket(
                ask='Export listings', ticket_rules='R', brief='B', context='C', team=Team(members=(ADA,)),
            )

        self.assertTrue(planner.call_args.kwargs['config'].is_one_ticket)
        self.assertEqual(spends, [Spend.TICKET])
        anchor = planner.return_value.run.call_args.kwargs['anchor']
        self.assertIsInstance(anchor, AskAnchor)
        self.assertIn('Export listings', anchor.render())
        self.assertIn('B', anchor.render())

    def test_should_not_write_a_ticket_over_a_held_checkout(self) -> None:
        with patch(PLANNER) as planner:
            outcome = self._planning(won=False).one_ticket(ask='A', ticket_rules='R')

        self.assertFalse(outcome.ok)
        planner.assert_not_called()

    def test_should_not_plan_over_a_checkout_somebody_else_holds(self) -> None:
        """A busy checkout is "come back later", and nobody is billed for it."""
        with patch(PLANNER) as planner:
            outcome = self._planning(won=False).from_brief(brief='A.', ticket_rules='R')

        self.assertFalse(outcome.ok)
        self.assertIn('few minutes', outcome.reason)
        planner.assert_not_called()

    def test_should_say_why_when_the_checkout_cannot_be_made_ready(self) -> None:
        planning = self._planning(ready_raises=RepoUnavailable('No credential for owner/atlas.'))
        with patch(PLANNER) as planner:
            outcome = planning.from_brief(brief='A.', ticket_rules='R')

        self.assertFalse(outcome.ok)
        self.assertIn('No credential', outcome.reason)
        planner.assert_not_called()
