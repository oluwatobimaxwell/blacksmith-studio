"""Tests for the line between a run that reads and a run that writes.

This is the service's security boundary, and it is enforced in three
places that have to agree: the tool list the CLI is given, the prompt
the agent is told, and the path check that decides whether either is
offered at all. The first two are cheap to assert and the third is the
one that matters, so it gets most of this file.

The mount is the fourth place, and the only one nothing here can
reach. `_is_worktree` exists precisely so the rule is also stated
somewhere testable.
"""

from __future__ import annotations

from pathlib import Path

from django.test import SimpleTestCase


class ModeTests(SimpleTestCase):
    def test_should_read_by_default(self) -> None:
        """A caller that says nothing gets no pen. Every existing
        caller of this service is one of those."""
        from services.claude_code.server.config import config

        mode = config.mode()

        self.assertEqual(mode.name, 'read')
        self.assertNotIn('Write', mode.tools)
        self.assertNotIn('Edit', mode.tools)

    def test_should_hand_a_writing_run_the_tools_to_write_with(
        self,
    ) -> None:
        """The whole bug this mode exists for: an agent asked to
        implement a ticket, given only a reader's tools, spent four
        minutes and a dollar discovering it could not type."""
        from services.claude_code.server.config import config

        mode = config.mode(write=True)

        self.assertEqual(mode.name, 'write')
        self.assertIn('Write', mode.tools)
        self.assertIn('Edit', mode.tools)

    def test_should_keep_the_reading_tools_in_a_writing_run(self) -> None:
        """Writing is reading plus a pen, never reading traded away:
        a change is written by someone who read the code first."""
        from services.claude_code.server.config import config

        read = config.mode()
        write = config.mode(write=True)

        self.assertTrue(set(read.tools).issubset(set(write.tools)))

    def test_should_not_let_a_run_execute_the_repository(self) -> None:
        """A teammate that could run the tests would write better
        changes, and would do it by executing code out of a repository
        we do not control. Deliberately absent, and worth a test
        because the next person to want green tests will reach for a
        bare `Bash` first."""
        from services.claude_code.server.config import config

        tools = config.mode(write=True).tools

        self.assertNotIn('Bash', tools)
        self.assertTrue(all(
            not tool.startswith('Bash') or tool.startswith('Bash(git ')
            or tool == 'Bash(cat:*)'
            for tool in tools
        ))

    def test_should_tell_the_agent_the_budget_it_actually_has(
        self,
    ) -> None:
        """The prompt quotes the number the CLI enforces. Told 32
        while the ceiling is 56 it wraps up early; told 56 while the
        ceiling is 32 it is cut off mid-change."""
        from services.claude_code.server.config import config

        mode = config.mode(write=True)

        self.assertIn(str(mode.max_turns), mode.system_prompt)
        self.assertNotIn('{max_turns}', mode.system_prompt)

    def test_should_give_a_writing_run_more_steps_than_a_reading_one(
        self,
    ) -> None:
        """Editing comes out of the same budget as the reading that
        preceded it, and the reading half is the size it always was."""
        from services.claude_code.server.config import config

        self.assertGreater(
            config.mode(write=True).max_turns, config.mode().max_turns,
        )


class WritablePathTests(SimpleTestCase):
    """Where a writing run is allowed to point.

    `.worktrees/<name>` is one branch cut for one task and thrown away
    after. Everything else under the workspace is somebody's actual
    source, and this container holds every project's.
    """

    def _refuses(self, path: str) -> None:
        from services.claude_code.server.handler import ClaudeCodeHandler

        self.assertFalse(ClaudeCodeHandler._is_worktree(Path(path)))

    def test_should_allow_a_projects_own_throwaway_tree(self) -> None:
        from services.claude_code.server.handler import ClaudeCodeHandler

        allowed = ClaudeCodeHandler._is_worktree(
            Path('/workspace/.worktrees/abc-def-123/feat-atl-7'),
        )

        self.assertTrue(allowed)

    def test_should_refuse_a_projects_whole_tree_directory(self) -> None:
        """Every tree that project has, rather than the one this run
        was given. A run writing here would be writing into work
        another ticket's run is mid-way through."""
        self._refuses('/workspace/.worktrees/abc-def-123')

    def test_should_refuse_a_tree_below_one_projects_own(self) -> None:
        """Deeper is a directory inside somebody's tree, which the
        agent reaches by writing files, not by being pointed at it."""
        self._refuses('/workspace/.worktrees/abc-def-123/feat-x/src')

    def test_should_refuse_a_project_checkout(self) -> None:
        """The case that matters. A checkout is the project's own
        source, and a run that could rewrite it would be rewriting
        work somebody else is mid-way through."""
        self._refuses('/workspace/abc-def-123')

    def test_should_refuse_the_worktree_root_itself(self) -> None:
        """Every project's trees at once, rather than one of them."""
        self._refuses('/workspace/.worktrees')

    def test_should_refuse_the_workspace_root(self) -> None:
        self._refuses('/workspace')

    def test_should_refuse_a_path_outside_the_workspace(self) -> None:
        self._refuses('/etc')

    def test_should_refuse_a_checkout_named_like_the_worktree_dir(
        self,
    ) -> None:
        """`relative_to` compares path segments, not text, so a
        sibling whose name merely starts the same way is outside. The
        test is here because a `startswith` check would pass every
        other case in this class and quietly let this one through."""
        self._refuses('/workspace/.worktrees-backup/abc')


class EffortTests(SimpleTestCase):
    """How hard each kind of run thinks.

    It was one container-wide setting, which meant a one-paragraph
    note about an unmoved branch was charged the same as writing a
    feature. That was never a decision.
    """

    def test_should_think_hardest_when_writing(self) -> None:
        """A change that has to compile and survive review is the job
        where thinking longer plainly pays."""
        from services.claude_code.server.config import config

        self.assertEqual(config.mode(write=True).effort, 'max')

    def test_should_spend_less_when_only_reading(self) -> None:
        """Roughly half a review's wall clock, for a quality cost
        three runs could not demonstrate — findings varied more
        between two `max` runs than between `max` and `high`."""
        from services.claude_code.server.config import config

        self.assertEqual(config.mode().effort, 'high')

    def test_should_keep_one_source_for_it(self) -> None:
        """The run's mode. The CLI reads the variable ahead of the
        option, and a container started with one in its `.env` would
        otherwise decide every run's effort."""
        from services.claude_code.server.config import config

        self.assertNotIn('CLAUDE_CODE_EFFORT_LEVEL', config.cli_env())
        self.assertEqual(config.cli_env(effort=config.mode().effort)['CLAUDE_CODE_EFFORT_LEVEL'], 'high')

    def test_should_name_an_effort_the_sdk_accepts(self) -> None:
        for mode in (config_mode(), config_mode(write=True)):
            self.assertIn(
                mode.effort, ('low', 'medium', 'high', 'xhigh', 'max'),
            )


def config_mode(**kwargs):
    from services.claude_code.server.config import config

    return config.mode(**kwargs)


class MoreDirsTests(SimpleTestCase):
    """The folders a run works in beside its own, as the Studio app a chat works on."""

    def _more(self, paths, *, write=True):
        from unittest.mock import patch

        from services.claude_code.server.handler import ClaudeCodeHandler

        with patch.object(ClaudeCodeHandler, '_resolve', staticmethod(lambda rel: Path('/workspace') / rel)):
            return ClaudeCodeHandler._more_dirs(paths, write=write)

    def test_should_let_a_writing_run_work_in_an_apps_folder_beside_its_tree(self) -> None:
        self.assertEqual(self._more(['.worktrees/apps/acme.roadmap']), [Path('/workspace/.worktrees/apps/acme.roadmap')])

    def test_should_refuse_a_writing_run_a_folder_that_is_not_a_throwaway_tree(self) -> None:
        self.assertIsNone(self._more(['abc-def-123']))
        self.assertIsNone(self._more(['.worktrees/apps']))

    def test_should_refuse_folders_not_given_as_a_list(self) -> None:
        self.assertIsNone(self._more('.worktrees/apps/acme.roadmap'))
