"""The runner: the agent's steps, and what it leaves behind.

Two things matter here and neither is visible from the outside. The
agent's own `done` must not end the run, and the patch has to be taken
from the tree after it stops rather than assumed.
"""

from __future__ import annotations

from pathlib import Path
from unittest.mock import MagicMock, patch

from django.test import SimpleTestCase

from services.developer.implement.local_runner import LocalAgentRunner

TREE = Path('/trees/p-1/feat-x--agent')
DIFF = 'diff --git a/x b/x\n+one\n'


def _runner(agent) -> 'LocalAgentRunner':
    return LocalAgentRunner(tree=TREE, agent=agent)


def _agent(events) -> MagicMock:
    agent = MagicMock()
    agent.watch.return_value = iter(events)
    return agent


def _drive(runner, diff: str = DIFF):
    """Run the generator to completion and give back both halves."""
    with patch(
        'services.developer.implement.local_runner.Repository',
    ) as repo:
        repo.return_value.pending_diff.return_value = diff
        generator = runner.watch(prompt='do the thing')
        seen = []
        try:
            while True:
                seen.append(next(generator))
        except StopIteration as stop:
            return seen, stop.value


class AgentEndingTests(SimpleTestCase):
    """The agent stopping is a step in this run, not the end of it.

    `ClaudeCode.watch` ends its own stream with a `done`, and whoever
    follows this stops at the first one they see. Passing the agent's
    through ended the run the moment it stopped typing — before the
    patch, the commit and the pull request — and the generator was
    abandoned where it stood, with nothing raised and nothing logged.
    """

    AGENT_DONE = {'kind': 'done', 'ok': True, 'text': 'Added the endpoint.'}

    def test_should_not_pass_the_agent_done_on(self) -> None:
        seen, _ = _drive(_runner(_agent([self.AGENT_DONE])))

        self.assertEqual([e for e in seen if e.get('kind') == 'done'], [])

    def test_should_keep_what_the_agent_said(self) -> None:
        """It becomes the pull request's body, so the text in that
        swallowed event is the one thing worth rescuing from it."""
        _, handoff = _drive(_runner(_agent([self.AGENT_DONE])))

        self.assertEqual(handoff.summary, 'Added the endpoint.')

    def test_should_take_the_patch_after_the_agent_stops(self) -> None:
        _, handoff = _drive(_runner(_agent([self.AGENT_DONE])))

        self.assertEqual(handoff.patch.diff, DIFF)

    def test_should_pass_every_other_step_through(self) -> None:
        step = {'kind': 'tool', 'name': 'Edit'}

        seen, _ = _drive(_runner(_agent([step, self.AGENT_DONE])))

        self.assertEqual(seen, [step])

    def test_should_report_an_empty_patch_when_nothing_was_written(
        self,
    ) -> None:
        _, handoff = _drive(_runner(_agent([self.AGENT_DONE])), diff='')

        self.assertTrue(handoff.wrote_nothing)


class WriteModeTests(SimpleTestCase):
    def test_should_ask_for_an_agent_that_can_write(self) -> None:
        """The sidecar reads by default, and a ticket cannot be
        implemented by reading. The failure is silent: the run
        completes, the agent explains what it would have changed, and
        there is simply nothing to commit."""
        agent = _agent([])

        _drive(_runner(agent))

        self.assertIs(agent.watch.call_args.kwargs['write'], True)

    def test_should_work_in_the_tree_it_was_given(self) -> None:
        agent = _agent([])

        _drive(_runner(agent))

        self.assertEqual(agent.watch.call_args.kwargs['cwd'], TREE)
