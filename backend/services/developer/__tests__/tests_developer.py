"""`ProjectSandboxDev` — the one door into the developer's work.

The work itself is tested part by part in `work/__tests__`. What is tested
here is the door: the public names callers use are still there, and each
hands its call to the part that does it, unchanged.
"""

from __future__ import annotations

from types import SimpleNamespace
from unittest.mock import MagicMock, patch

from django.test import SimpleTestCase

from services.developer import ProjectSandboxDev
from services.developer.spend import Spend
from services.developer.work import ProjectCheckout

PROJECT = SimpleNamespace(id='abc-123', repo_full_name='owner/atlas')


class CheckoutWithoutAnInstanceTests(SimpleTestCase):
    """`ROOT`, `checkout_for` and `discard` are used before, or after, there
    is a project to build a developer for."""

    def test_should_share_the_checkouts_root(self) -> None:
        self.assertEqual(ProjectSandboxDev.ROOT, ProjectCheckout.ROOT)

    def test_should_find_a_checkout_by_id(self) -> None:
        self.assertEqual(ProjectSandboxDev.checkout_for('abc-123'), ProjectCheckout.ROOT / 'abc-123')

    def test_should_discard_a_checkout_by_id(self) -> None:
        with patch.object(ProjectCheckout, 'discard', return_value=True) as discard:
            self.assertTrue(ProjectSandboxDev.discard('abc-123'))

        discard.assert_called_once_with('abc-123')


class ConstructionTests(SimpleTestCase):
    def test_should_share_one_github_manager_and_checkout_between_the_parts(self) -> None:
        """Each manager built mints its own installation token, and each
        checkout its own "made current once"."""
        with patch('services.developer.work.context.GithubManager') as github, \
                patch('services.developer.work.context.ClaudeCode'):
            dev = ProjectSandboxDev(PROJECT)

        github.assert_called_once_with(PROJECT, user=None)
        works = {id(part._work) for part in (
            dev._reviews, dev._implementation, dev._planning, dev._questions,
        )}
        self.assertEqual(len(works), 1)
        self.assertIs(dev._reviews._work.checkout, dev._checkout)


class DelegationTests(SimpleTestCase):
    def setUp(self) -> None:
        # Built without `__init__`: each part is a stand-in, so what is
        # checked is only the hand-off.
        self.dev = ProjectSandboxDev.__new__(ProjectSandboxDev)
        for name in ('_checkout', '_reviews', '_implementation', '_planning', '_questions'):
            setattr(self.dev, name, MagicMock())
        self.task = MagicMock()

    def test_should_hand_reviewing_to_the_reviews(self) -> None:
        ground = MagicMock()
        self.dev.review(self.task, persona='Lars', ground=ground)
        self.dev.publish_review(self.task, 'outcome', persona='Lars', ground=ground)
        self.dev.reply(self.task, persona='Lars')

        self.dev._reviews.review.assert_called_once_with(
            self.task, persona='Lars', on_start=None, ground=ground, on_event=None,
        )
        self.dev._reviews.publish.assert_called_once_with(self.task, 'outcome', persona='Lars', ground=ground)
        self.dev._reviews.reply.assert_called_once_with(self.task, persona='Lars')

    def test_should_hand_a_tickets_work_to_its_writer(self) -> None:
        runner = MagicMock()
        self.dev.watch_implementation(self.task, runner=runner, run_id='r-1', pushed_before=True)

        self.dev._implementation.watch.assert_called_once_with(
            self.task, author='A teammate', runner=runner, prompt=None, inbox=None, run_id='r-1',
            pushed_before=True,
        )

    def test_should_hand_planning_to_the_planner(self) -> None:
        self.dev.plan_from_brief(brief='B', ticket_rules='R', feature='F')
        self.dev.plan_from_feature(feature='F', ticket_rules='R')
        self.dev.propose_sprint(competency='C', ticket_rules='R', standing='S')
        self.dev.write_ticket(ask='A', ticket_rules='R')
        self.dev.propose_brief(intent='I')

        planning = self.dev._planning
        self.assertEqual(planning.from_brief.call_args.kwargs['feature'], 'F')
        self.assertEqual(planning.from_feature.call_args.kwargs['feature'], 'F')
        self.assertEqual(planning.from_competency.call_args.kwargs['standing'], 'S')
        self.assertEqual(planning.one_ticket.call_args.kwargs['ask'], 'A')
        planning.propose.assert_called_once_with(intent='I', sections=(), team=None)

    def test_should_hand_questions_to_the_questions(self) -> None:
        self.dev.ask('what')
        self.dev.find('where')
        self.dev.watch_find('where')
        self.dev.watch('draw', kind=Spend.DESIGN)

        self.dev._questions.ask.assert_called_once_with('what')
        self.dev._questions.find.assert_called_once_with('where')
        self.dev._questions.watch_find.assert_called_once_with('where')
        self.dev._questions.watch.assert_called_once_with('draw', schema=None, kind=Spend.DESIGN)

    def test_should_hand_the_checkout_to_the_checkout(self) -> None:
        self.dev.sync()
        self.dev.head_branch()
        self.dev.ensure_ready()
        self.dev.cleanup()

        for name in ('sync', 'head_branch', 'ensure_ready', 'cleanup'):
            getattr(self.dev._checkout, name).assert_called_once_with()
