"""A chat that chose a base branch: its branch, new, is cut from that base, and the agent is told it."""

from __future__ import annotations

from services.developer.implement import BranchUnavailable

from apps.sandboxes.__tests__.tests_sandbox_runner import _Box, _Run


class _BaseBox(_Box):
    """GitHub has the base branch, `develop`, and not yet the chat's own."""

    def __init__(self, *, has_base: bool = True) -> None:
        super().__init__()
        self.has_base = has_base
        self.started_on: str | None = None

    def fetch_branch(self, branch):
        return self.has_base and branch == 'develop'

    def start_on(self, branch):
        self.started_on = branch


class BaseBranchTests(_Run):
    def setUp(self) -> None:
        super().setUp()
        self.task.base_branch = 'develop'

    def test_should_cut_a_new_branch_from_the_chosen_base_and_say_so(self) -> None:
        self.box = _BaseBox()
        said: list[str] = []

        self.drive(on_progress=said.append)

        self.assertEqual(self.box.started_on, 'develop')
        self.assertIn('Starting from develop', said)
        self.assertIn('open its pull request against `develop`', self.box.agent.watch.call_args.kwargs['prompt'])

    def test_should_not_start_from_the_default_when_the_base_cannot_be_fetched(self) -> None:
        self.box = _BaseBox(has_base=False)

        with self.assertRaises(BranchUnavailable):
            self.drive()

        self.box.agent.watch.assert_not_called()

    def test_should_leave_a_chat_with_no_base_chosen_on_the_default_branch(self) -> None:
        self.task.base_branch = ''
        self.box = _BaseBox()

        self.drive()

        self.assertIsNone(self.box.started_on)
