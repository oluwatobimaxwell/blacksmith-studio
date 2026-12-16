"""`review/` — the contract, the anchoring split, and the verdict."""

from __future__ import annotations

from django.test import SimpleTestCase

from services.developer.review.findings import (
    Finding,
    FindingsResponse,
)
from services.developer.review.prompt import ReviewPrompt
from services.developer.review.publisher import Publisher
from services.developer.review.severity import Severity

from services.developer.review.__tests__ import finding


class SeverityTests(SimpleTestCase):
    def test_should_order_from_low_to_critical(self) -> None:
        """Callers filter on `>=` and the verdict reads the top."""
        self.assertLess(Severity.LOW, Severity.MEDIUM)
        self.assertLess(Severity.HIGH, Severity.CRITICAL)

    def test_should_parse_the_word_the_agent_answers_with(self) -> None:
        self.assertIs(Severity.parse('CRITICAL'), Severity.CRITICAL)
        self.assertIs(Severity.parse(' high '), Severity.HIGH)

    def test_should_refuse_a_word_outside_the_scale(self) -> None:
        with self.assertRaises(ValueError):
            Severity.parse('catastrophic')


class FindingTests(SimpleTestCase):
    def test_should_accept_the_severity_as_a_word(self) -> None:
        self.assertIs(finding(severity='high').severity, Severity.HIGH)

    def test_should_refuse_a_severity_it_cannot_place(self) -> None:
        with self.assertRaises(Exception):
            finding(severity='spicy')

    def test_should_allow_a_finding_with_nothing_to_read(self) -> None:
        self.assertEqual(finding(things_to_learn='').things_to_learn, '')

    def test_should_ignore_a_field_the_agent_invented(self) -> None:
        """The schema is enforced by the CLI; this is the narrow case
        it cannot cover."""
        self.assertFalse(hasattr(finding(confidence=0.9), 'confidence'))


class PublisherTests(SimpleTestCase):
    ANCHORS = {'app/views.py': {12, 13}}

    def _built(self, findings, summary='Looked at the change.'):
        return Publisher(
            FindingsResponse(summary=summary, findings=findings),
            self.ANCHORS,
        ).build()

    def test_should_approve_when_there_is_nothing_to_say(self) -> None:
        review = self._built([])

        self.assertEqual(review.event, 'APPROVE')
        self.assertEqual(review.comments, [])

    def test_should_ask_for_changes_on_anything_it_posted(self) -> None:
        """`min_severity` has already dropped what was not worth
        posting, so everything left is something to act on — and the
        done gate refuses to close the task on any of it either way."""
        for severity in ('low', 'medium', 'high', 'critical'):
            self.assertEqual(
                self._built([finding(severity=severity)]).event,
                'REQUEST_CHANGES',
                severity,
            )

    def test_should_never_land_as_a_bare_comment(self) -> None:
        """"Looked at it, no opinion" is the one thing a review is
        never. `COMMENT` is only GitHub's own downgrade when the App
        reviews a pull request it opened."""
        self.assertNotIn(
            'COMMENT',
            {self._built([]).event, self._built([finding()]).event},
        )

    def test_should_anchor_a_finding_on_a_line_in_the_diff(self) -> None:
        review = self._built([finding(line=12)])

        self.assertEqual(review.inline_count, 1)
        self.assertEqual(review.summary_count, 0)
        self.assertEqual(review.comments[0]['path'], 'app/views.py')
        self.assertEqual(review.comments[0]['line'], 12)
        self.assertEqual(review.comments[0]['side'], 'RIGHT')
        self.assertNotIn('Refers to line', review.comments[0]['body'])

    def test_should_snap_a_near_miss_to_the_nearest_shown_line(
        self,
    ) -> None:
        """The reviewer anchors where the problem lives, which is
        often a few lines outside what the diff shows. Nearby, the
        margin still beats the summary — and the comment opens by
        naming its real line."""
        review = self._built([finding(line=15)])

        self.assertEqual(review.summary_count, 0)
        self.assertEqual(review.comments[0]['line'], 13)
        self.assertIn('Refers to line 15', review.comments[0]['body'])
        self.assertIn('Unbounded query', review.comments[0]['body'])

    def test_should_not_snap_farther_than_a_comment_can_reach(
        self,
    ) -> None:
        """Ten lines out still reads as beside its subject; eleven
        sits on unrelated code, and the summary is the honest place."""
        self.assertEqual(self._built([finding(line=23)]).inline_count, 1)
        self.assertEqual(self._built([finding(line=24)]).summary_count, 1)

    def test_should_move_an_unanchorable_finding_into_the_summary(
        self,
    ) -> None:
        """GitHub rejects the whole review if one comment names a line
        outside the diff, so it is delivered in the body instead."""
        review = self._built([finding(line=999)])

        self.assertEqual(review.comments, [])
        self.assertEqual(review.summary_count, 1)
        self.assertIn('app/views.py:999', review.body)
        self.assertIn('Unbounded query', review.body)

    def test_should_move_a_finding_in_a_file_with_no_patch(self) -> None:
        """Binaries and files too large for GitHub to inline."""
        review = self._built([finding(file='logo.png', line=1)])

        self.assertEqual(review.comments, [])
        self.assertEqual(review.summary_count, 1)

    def test_should_render_a_finding_for_its_reader(self) -> None:
        body = Publisher.render(finding())

        self.assertIn('[medium] Unbounded query', body)
        self.assertIn('A project with 10k tasks', body)
        self.assertIn('evaluated in full before the slice', body)

    def test_should_carry_a_link_through_untouched(self) -> None:
        """The explanation is markdown in someone's voice, and GitHub
        renders it. Nothing here reformats it."""
        self.assertIn(
            '[Limiting QuerySets](https://docs.djangoproject.com'
            '/en/5.0/topics/db/queries/#limiting-querysets)',
            Publisher.render(finding()),
        )

    def test_should_not_label_the_explanation(self) -> None:
        """A bold heading over it turns a colleague talking back into
        a form field."""
        self.assertNotIn('Worth reading', Publisher.render(finding()))

    def test_should_leave_out_the_explanation_when_there_is_none(
        self,
    ) -> None:
        body = Publisher.render(finding(things_to_learn=''))

        self.assertTrue(body.endswith('10k tasks loads every row.'))

    def test_should_fall_back_when_the_agent_summarised_nothing(
        self,
    ) -> None:
        self.assertEqual(self._built([], summary='   ').body,
                         'Nothing to add.')


class _Project:
    mode = 'apprenticeship'


class _Sprint:
    project = _Project()
    code = 'BG2S1'
    name = 'Ship the banner'
    goal = 'Replace the popup'
    brief = ''


class _Task:
    code = 'BG2S1-010'
    title = 'Replace the sprint popup with a banner'
    description = 'The popup steals focus.'
    priority = 'high'
    sprint = _Sprint()


class ReviewPromptModeTests(SimpleTestCase):
    def _prompt(self, mode: str) -> str:
        task = _Task()
        task.sprint = type('Sprint', (_Sprint,), {'project': type('Project', (), {'mode': mode})()})()
        return ReviewPrompt.build(task=task, pr_number=42, head='h', base='b')

    def test_should_leave_the_repair_to_an_apprentice(self) -> None:
        prompt = self._prompt('apprenticeship')

        self.assertIn('The author is an apprentice', prompt)
        self.assertIn('Do not tell them what to change.', prompt)

    def test_should_give_a_professional_the_fix(self) -> None:
        prompt = self._prompt('professional')

        self.assertIn('The author is a colleague', prompt)
        self.assertIn('say what to change', prompt)
        self.assertNotIn('Do not tell them what to change.', prompt)
        self.assertNotIn('apprentice', prompt)


class ReviewPromptTests(SimpleTestCase):
    def _prompt(self) -> str:
        return ReviewPrompt.build(
            task=_Task(), pr_number=42,
            head='origin/feat/banner', base='origin/main',
        )

    def test_should_lead_with_whoever_is_signing_the_review(self) -> None:
        """A review lands under someone's name. Findings written in
        nobody's voice arrive from nobody."""
        prompt = ReviewPrompt.build(
            task=_Task(), pr_number=42, head='h', base='b',
            persona='You are Lars, a Staff Engineer.',
        )

        self.assertTrue(prompt.startswith('You are Lars'))
        self.assertIn('reviewing a pull request', prompt)

    def test_should_read_fine_with_nobody_named(self) -> None:
        """The package reviews code; who signs it is the caller's
        business, and there may be no one."""
        prompt = ReviewPrompt.build(
            task=_Task(), pr_number=42, head='h', base='b',
        )

        self.assertTrue(prompt.startswith('You are reviewing'))

    def test_should_tell_the_agent_to_take_its_own_diff(self) -> None:
        prompt = self._prompt()

        self.assertIn('git merge-base origin/main origin/feat/banner',
                      prompt)
        self.assertIn('git diff <that sha> origin/feat/banner', prompt)

    def test_should_warn_that_the_tree_is_at_the_base(self) -> None:
        """Otherwise the agent reads a changed file as it was before
        the change and reports on the wrong text."""
        self.assertIn('git show origin/feat/banner:<path>', self._prompt())

    def test_should_carry_the_ticket_it_is_judged_against(self) -> None:
        prompt = self._prompt()

        self.assertIn('BG2S1-010: Replace the sprint popup', prompt)
        self.assertIn('The popup steals focus.', prompt)
        self.assertIn('Goal: Replace the popup', prompt)

    def test_should_ask_for_something_the_author_can_go_and_read(
        self,
    ) -> None:
        self.assertIn('apprentice', self._prompt())

    def test_should_tell_the_agent_to_anchor_on_the_diff(self) -> None:
        """A line the diff does not show cannot hold an inline
        comment, and only the model can pick a better one."""
        self.assertIn('Anchor on a line the diff shows', self._prompt())

    def test_should_say_an_empty_history_search_means_it_did_not_happen(
        self,
    ) -> None:
        """The clone is whole, so silence from `git log -S` is an
        answer rather than a gap."""
        self.assertIn("an empty result means it did not happen",
                      self._prompt())

    def test_should_truncate_a_runaway_description(self) -> None:
        class _Long(_Task):
            description = 'x' * 9_000

        prompt = ReviewPrompt.build(
            task=_Long(), pr_number=1, head='h', base='b',
        )

        self.assertIn('truncated at 4000 chars', prompt)
