"""The run's contract: every path ends in exactly one `done`.

That is what `InPlaceMessage.follow` relies on, so it is what this
holds. The runner and the landing are both fakes; what is under test
is the order of a run and what each ending means.
"""

from __future__ import annotations

from pathlib import Path
from typing import Any, Iterator
from unittest.mock import MagicMock

from django.test import SimpleTestCase

from services.developer.github.repository import GitError
from services.developer.implement.handoff import RunHandoff
from services.developer.implement.implementer import Implementer
from services.developer.implement.patch import RunPatch
from services.developer.implement.result import ImplementPass
from services.developer.implement.runner import AgentRunner
from services.developer.implement.session_unresponsive import SessionUnresponsive
from services.developer.implement.workspace import RunWorkspace

PATCH = RunPatch('diff --git a/x b/x\n+one line\n')


class _Task:
    title = 'Add the reviews endpoint'
    description = 'Reviewers can read every round.'
    code = 'ATL-7'


class _FakeRunner(AgentRunner):
    """Yields what it was given and hands back what it was told to."""

    def __init__(
        self, events: list[dict] | None = None,
        handoff: RunHandoff | None = None,
    ) -> None:
        self.events = events or []
        self.handoff = handoff or RunHandoff(patch=PATCH, summary='Did it.')
        self.tree: Path | None = None
        self.prompt = ''

    def watch(self, *, prompt: str, target: Any = None) -> Iterator[dict[str, Any]]:
        self.prompt = prompt
        for event in self.events:
            yield event
        return self.handoff


def _workspace() -> RunWorkspace:
    return RunWorkspace(
        landing=Path('/trees/p-1/feat-atl-7'),
        agent=Path('/trees/p-1/feat-atl-7--agent'),
        branch='feat/atl-7',
        base='main',
        remote_url='https://x@github.com/acme/atlas.git',
    )


def _implementer(runner=None, landing=None, workspace=None) -> Implementer:
    return Implementer(
        task=_Task(),
        workspace=workspace or _workspace(),
        runner=runner or _FakeRunner(),
        author='Tunde',
        landing=landing or _landing(),
    )


def _landing(sha: str = 'abc123') -> MagicMock:
    landing = MagicMock()
    landing.land.return_value = sha
    return landing


class ImplementerTests(SimpleTestCase):
    def test_should_end_in_exactly_one_done(self) -> None:
        events = list(_implementer().watch())

        self.assertEqual(
            len([e for e in events if e.get('kind') == 'done']), 1,
        )
        self.assertEqual(events[-1]['kind'], 'done')

    def test_should_carry_the_branch_and_sha_on_a_run_that_wrote(
        self,
    ) -> None:
        events = list(_implementer(landing=_landing('deadbee')).watch())

        outcome = events[-1]['outcome']
        self.assertTrue(outcome.ok)
        self.assertEqual(outcome.branch, 'feat/atl-7')
        self.assertEqual(outcome.commit_sha, 'deadbee')

    def test_should_keep_what_the_agent_said_for_the_pull_request(
        self,
    ) -> None:
        """The prose is the only thing a reader gets that explains the
        diff, and it becomes the pull request's body."""
        runner = _FakeRunner(
            handoff=RunHandoff(patch=PATCH, summary='Added the endpoint.'),
        )

        events = list(_implementer(runner=runner).watch())

        self.assertEqual(events[-1]['text'], 'Added the endpoint.')

    def test_should_not_land_a_run_that_changed_nothing(self) -> None:
        """A teammate that read the code and found the ticket already
        satisfied has done its job. It is not a failure, and there is
        nothing to commit."""
        landing = _landing()
        runner = _FakeRunner(handoff=RunHandoff(patch=RunPatch('')))

        events = list(_implementer(runner=runner, landing=landing).watch())

        landing.land.assert_not_called()
        outcome = events[-1]['outcome']
        self.assertFalse(outcome.ok)
        self.assertEqual(outcome.reason, ImplementPass.NO_CHANGE)

    def test_should_pass_the_agent_own_steps_through_unchanged(
        self,
    ) -> None:
        """They end up in front of somebody watching a ticket, and
        should not be able to tell which half produced them."""
        step = {'kind': 'tool', 'name': 'Read'}
        runner = _FakeRunner(events=[step])

        events = list(_implementer(runner=runner).watch())

        self.assertIn(step, events)

    def test_should_say_what_it_is_doing_around_the_agent(self) -> None:
        events = list(_implementer().watch())
        lines = [e['line'] for e in events if e.get('kind') == 'log']

        self.assertTrue(any('feat/atl-7' in line for line in lines))

    def test_should_tell_the_runner_about_the_ticket(self) -> None:
        runner = _FakeRunner()

        list(_implementer(runner=runner).watch())

        self.assertIn('ATL-7', runner.prompt)

    def test_should_turn_a_git_refusal_into_an_ending(self) -> None:
        """A generator that throws halfway leaves whoever is watching
        unable to tell a slow step from a dead run."""
        landing = _landing()
        landing.land.side_effect = GitError('patch does not apply')

        events = list(_implementer(landing=landing).watch())

        outcome = events[-1]['outcome']
        self.assertFalse(outcome.ok)
        self.assertEqual(outcome.reason, ImplementPass.FAILED)

    def test_should_end_a_session_whose_sandbox_stopped_responding_with_its_own_reason(self) -> None:
        runner = _FakeRunner()
        runner.watch = MagicMock(side_effect=SessionUnresponsive())

        outcome = list(_implementer(runner=runner).watch())[-1]['outcome']

        self.assertEqual(outcome.reason, ImplementPass.UNRESPONSIVE)
        self.assertIn('stopped responding', outcome.message)

    def test_should_not_show_gits_own_words(self) -> None:
        """They are its stderr, which names the remote."""
        landing = _landing()
        landing.land.side_effect = GitError('fatal: unable to access https://x-access-token@github.com/acme/atlas')

        outcome = list(_implementer(landing=landing).watch())[-1]['outcome']

        self.assertNotIn('github.com', outcome.message)
        self.assertIn('Nothing has been pushed', outcome.message)

    def test_should_take_the_trees_away_whatever_happened(self) -> None:
        landing = _landing()
        landing.land.side_effect = RuntimeError('boom')
        workspace = MagicMock(wraps=_workspace())
        workspace.branch = 'feat/atl-7'
        workspace.base = 'main'
        workspace.agent = Path('/trees/a')

        list(_implementer(landing=landing, workspace=workspace).watch())

        workspace.discard.assert_called_once()


class NoRoomTests(SimpleTestCase):
    """A node with no room is not a failed run.

    It has to leave here as a `done` like every other ending, because
    whoever follows a run swallows exceptions on purpose — a
    background job that dies must not leave somebody staring at an
    opening line forever. An exception raised through that is an
    exception nobody ever sees, and the retry waiting on it never
    fires.
    """

    def _implementer_raising(self, error):
        runner = _FakeRunner()

        def blow_up(*, prompt, target=None):
            raise error
            yield  # pragma: no cover — makes this a generator

        runner.watch = blow_up
        return _implementer(runner=runner)

    def test_should_end_as_busy_rather_than_failed(self) -> None:
        from services.developer.container import AtCapacity

        events = list(self._implementer_raising(AtCapacity('full')).watch())

        outcome = events[-1]['outcome']
        self.assertEqual(outcome.reason, ImplementPass.BUSY)

    def test_should_still_end_in_exactly_one_done(self) -> None:
        from services.developer.container import AtCapacity

        events = list(self._implementer_raising(AtCapacity('full')).watch())

        self.assertEqual(
            len([e for e in events if e.get('kind') == 'done']), 1,
        )

    def test_should_say_something_a_person_can_act_on(self) -> None:
        from services.developer.container import AtCapacity

        events = list(self._implementer_raising(AtCapacity('full')).watch())

        self.assertIn('busy', events[-1]['outcome'].message.lower())

    def test_should_wait_for_github_to_catch_up_rather_than_fail(self) -> None:
        from services.developer.container import RepoNotReady

        outcome = list(self._implementer_raising(RepoNotReady('not yet')).watch())[-1]['outcome']

        self.assertEqual((outcome.reason, outcome.message), (ImplementPass.BUSY, RepoNotReady.WAITING))

    def test_should_tell_the_owner_how_to_restore_access_github_refused(self) -> None:
        from services.developer.container import RepoAccessRefused

        outcome = list(self._implementer_raising(RepoAccessRefused('clone refused')).watch())[-1]['outcome']

        self.assertEqual((outcome.reason, outcome.message), (ImplementPass.NO_REPO, RepoAccessRefused.ADVICE))
        self.assertIn('reconnect GitHub', outcome.message)

    def test_should_still_treat_anything_else_as_a_failure(self) -> None:
        events = list(self._implementer_raising(RuntimeError('boom')).watch())

        self.assertEqual(events[-1]['outcome'].reason, ImplementPass.FAILED)


class _PushingRunner(_FakeRunner):
    pushes = True


class SelfPushingRunnerTests(SimpleTestCase):
    """A runner that pushes through the git gate: no trees here, nothing to land."""

    def _run(self, handoff: RunHandoff):
        from services.developer.implement.target import RunTarget

        landing = _landing()
        runner = _PushingRunner(handoff=handoff)
        events = list(Implementer(
            task=_Task(), workspace=RunTarget(branch='feat/atl-7'), runner=runner, author='Tunde', landing=landing,
        ).watch())
        return events[-1], landing, runner

    def test_should_report_what_the_runner_pushed_without_landing_it(self) -> None:
        done, landing, _ = self._run(RunHandoff(pushed_sha='f00d', summary='Did it.'))

        self.assertTrue(done['outcome'].ok)
        self.assertEqual((done['outcome'].branch, done['outcome'].commit_sha), ('feat/atl-7', 'f00d'))
        self.assertEqual(done['text'], 'Did it.')
        landing.land.assert_not_called()

    def test_should_say_nothing_changed_when_nothing_was_pushed(self) -> None:
        done, landing, _ = self._run(RunHandoff(summary='Nothing to do.'))

        self.assertEqual(done['outcome'].reason, 'no_change')
        landing.land.assert_not_called()

    def test_should_leave_the_branch_note_to_the_runner(self) -> None:
        _, _, runner = self._run(RunHandoff(pushed_sha='f00d'))

        self.assertNotIn('Where the branch stands', runner.prompt)
