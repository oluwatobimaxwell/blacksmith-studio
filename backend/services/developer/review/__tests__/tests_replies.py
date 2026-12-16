"""`replies/` — answering the apprentice on the thread.

The lighter half of reviewing, and the half with the sharpest failure
mode: two agents in one thread talk until somebody stops them, and
here both of them are us.
"""

from __future__ import annotations

from unittest import mock

from django.test import SimpleTestCase

from services.developer.review.replies.prompt import ReplyPrompt
from services.developer.review.replies.responder import ThreadResponder
from services.developer.review.replies.thread import Thread, ThreadComment

BOT = 'lars[bot]'


def _comments(*pairs) -> list[dict]:
    return [
        {'user_login': author, 'body': body} for author, body in pairs
    ]


class ThreadTests(SimpleTestCase):
    def test_should_drop_a_comment_with_nothing_in_it(self) -> None:
        thread = Thread.of(_comments(('a', 'hi'), ('b', '  ')), limit=10)
        self.assertEqual(len(thread.comments), 1)

    def test_should_keep_the_most_recent_when_capped(self) -> None:
        """The tail, not the head: the last turns are what is being
        answered, and the opening of a forty-comment argument is
        context nobody needs for it."""
        thread = Thread.of(
            _comments(('a', '1'), ('a', '2'), ('a', '3')), limit=2,
        )
        self.assertEqual([c.body for c in thread.comments], ['2', '3'])

    def test_should_name_an_author_github_stripped(self) -> None:
        thread = Thread.of([{'user_login': None, 'body': 'x'}], limit=10)
        self.assertEqual(thread.comments[0].author, 'author')

    def test_should_be_falsey_when_there_is_nothing_to_answer(self) -> None:
        self.assertFalse(Thread.of([], limit=10))

    def test_should_label_every_line_with_who_wrote_it(self) -> None:
        rendered = Thread.of(
            _comments((BOT, 'Unbounded query'), ('apprentice', 'Fixed.')),
            limit=10,
        ).render()

        self.assertIn(f'[{BOT}]', rendered)
        self.assertIn('[apprentice]', rendered)


class ReplyPromptTests(SimpleTestCase):
    def test_should_say_which_label_is_ours(self) -> None:
        """The transcript loses the implicit 'this turn was you' that
        chat roles carried, so the instructions have to say it."""
        prompt = ReplyPrompt.build(
            thread=Thread.of(_comments(('apprentice', 'why?')), limit=10),
            pr_number=11, pr_title='Add pagination', bot_login=BOT,
        )
        self.assertIn(f'`{BOT}` are yours', prompt)

    def test_should_licence_going_to_read_the_code(self) -> None:
        """The reason this path moved off a bare model at all."""
        prompt = ReplyPrompt.build(
            thread=Thread.of(_comments(('apprentice', 'why?')), limit=10),
            pr_number=11, pr_title='x', bot_login=BOT,
        )
        self.assertIn('go and check before', prompt)

    def test_should_lead_with_the_persona(self) -> None:
        prompt = ReplyPrompt.build(
            thread=Thread.of(_comments(('a', 'x')), limit=10),
            pr_number=1, pr_title='t', bot_login=BOT,
            persona='You are Lars.',
        )
        self.assertTrue(prompt.startswith('You are Lars.'))


class ThreadResponderTests(SimpleTestCase):
    def _responder(self, *, github, agent):
        return ThreadResponder(
            github=github, agent=agent, cwd='/workspace/x',
            pull_request=mock.Mock(
                title='Add pagination', body='does the thing',
            ),
            pr_number=11, bot_login=BOT, max_comments=30,
        )

    @staticmethod
    def _github(comments):
        github = mock.Mock()
        github.issue_comments.return_value = comments
        return github

    def test_should_post_what_the_agent_wrote(self) -> None:
        github = self._github(
            _comments(('apprentice', 'why does this matter?')),
        )
        agent = mock.Mock()
        agent.ask_json.return_value = {'body': 'Because it is O(n) per row.'}

        posted = self._responder(github=github, agent=agent).respond()

        self.assertEqual(posted, 'Because it is O(n) per row.')
        github.comment.assert_called_once_with(
            11, 'Because it is O(n) per row.',
        )

    def test_should_not_answer_itself(self) -> None:
        """A runaway loop is the failure mode worth being most careful
        about here."""
        github = self._github(
            _comments(('apprentice', 'why?'), (BOT, 'because')),
        )
        agent = mock.Mock()

        self.assertIsNone(
            self._responder(github=github, agent=agent).respond(),
        )
        agent.ask_json.assert_not_called()
        github.comment.assert_not_called()

    def test_should_say_nothing_on_an_empty_thread(self) -> None:
        github = self._github([])
        agent = mock.Mock()

        self.assertIsNone(
            self._responder(github=github, agent=agent).respond(),
        )
        agent.ask_json.assert_not_called()

    def test_should_stay_quiet_rather_than_post_an_empty_reply(
        self,
    ) -> None:
        github = self._github(_comments(('apprentice', 'thanks')))
        agent = mock.Mock()
        agent.ask_json.return_value = {'body': '  '}

        self.assertIsNone(
            self._responder(github=github, agent=agent).respond(),
        )
        github.comment.assert_not_called()

    def test_should_report_nothing_when_the_post_fails(self) -> None:
        github = self._github(_comments(('apprentice', 'why?')))
        github.comment.side_effect = RuntimeError('422')
        agent = mock.Mock()
        agent.ask_json.return_value = {'body': 'Because.'}

        self.assertIsNone(
            self._responder(github=github, agent=agent).respond(),
        )

    def test_should_survive_an_agent_that_falls_over(self) -> None:
        github = self._github(_comments(('apprentice', 'why?')))
        agent = mock.Mock()
        agent.ask_json.side_effect = RuntimeError('down')

        self.assertIsNone(
            self._responder(github=github, agent=agent).respond(),
        )

    def test_should_read_ours_off_the_last_turn_only(self) -> None:
        thread = Thread(comments=(
            ThreadComment(BOT, 'mine'), ThreadComment('apprentice', 'theirs'),
        ))
        self.assertFalse(ThreadResponder.is_ours(thread, BOT))
