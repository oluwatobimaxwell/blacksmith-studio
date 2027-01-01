"""`ProgressLine` — one sidecar step, as a sentence.

Untested until a real run put its output in front of somebody, which
is how both of the things fixed here shipped: every path in a sandbox
read `job/tree/frontend/...`, and every shell command naming a path
came out mangled. Both are pure string work over input we do not
control, which is exactly what a test is cheap at and a real run is
expensive at.
"""

from __future__ import annotations

from django.test import SimpleTestCase

from apps.ai.services.progress_line import MAX_DETAIL_CHARS, ProgressLine


def tool(name: str, summary: str) -> dict:
    return {'kind': 'tool', 'name': name, 'summary': summary}


class VerbTests(SimpleTestCase):
    def test_should_name_a_skill_taken_up_without_its_plugin(self) -> None:
        self.assertEqual(
            ProgressLine.describe(tool('Skill', 'skill=blacksmith:create-pr')),
            'using the skill `create-pr`',
        )

    def test_should_say_nothing_for_a_task_list_call(self) -> None:
        """The list is shown whole, as its own checklist."""
        self.assertEqual(ProgressLine.describe(tool('TaskList', '')), '')

    def test_should_say_reading_for_a_read(self) -> None:
        self.assertEqual(
            ProgressLine.describe(tool('Read', 'file_path=a.py')),
            'reading `a.py`',
        )

    def test_should_say_a_write_is_a_write(self) -> None:
        """The one thing a progress line must not get wrong: an edit
        read as "looking at users.py" while it was rewriting it."""
        for name in ('Write', 'Edit', 'MultiEdit'):
            with self.subTest(tool=name):
                self.assertIn(
                    ProgressLine.describe(tool(name, 'file_path=a.py'))
                    .split()[0],
                    ('writing', 'editing'),
                )

    def test_should_fall_back_rather_than_name_a_tool(self) -> None:
        self.assertEqual(
            ProgressLine.describe(tool('SomethingNew', 'x=y')),
            'looking at `y`',
        )

    def test_should_say_nothing_about_a_step_that_is_not_a_tool(
        self,
    ) -> None:
        self.assertEqual(ProgressLine.describe({'kind': 'status'}), '')


class SandboxPathTests(SimpleTestCase):
    """A sandbox mounts its tree at a fixed path, and every line of a
    real run carried the tail of it."""

    def test_should_drop_the_sandbox_tree_prefix(self) -> None:
        line = ProgressLine.describe(tool(
            'Read',
            'file_path=/workspace/.worktrees/job/tree/frontend/auth.ts',
        ))

        self.assertEqual(line, 'reading `frontend/auth.ts`')
        self.assertNotIn('job/tree', line)

    def test_should_drop_a_shared_machines_worktree_prefix(self) -> None:
        """`.worktrees/<project>/<tree>/` — two segments, not one."""
        line = ProgressLine.describe(tool(
            'Read',
            'file_path=/workspace/.worktrees/proj-1/feat-x/api/views.py',
        ))

        self.assertEqual(line, 'reading `api/views.py`')

    def test_should_drop_the_checkouts_project_directory(self) -> None:
        line = ProgressLine.describe(tool(
            'Read', 'file_path=/workspace/proj-1/api/views.py',
        ))

        self.assertEqual(line, 'reading `api/views.py`')

    def test_should_say_nothing_in_particular_about_the_tree_itself(
        self,
    ) -> None:
        """Naming the directory would put our own bookkeeping in front
        of somebody who has never seen it."""
        self.assertEqual(
            ProgressLine.describe(tool(
                'Read', 'file_path=/workspace/.worktrees/job/tree',
            )),
            'looking through the code',
        )


class CommandTests(SimpleTestCase):
    """Half of what arrives is a shell command with a path in the
    middle of it. Taking the tail after the first match worked by
    luck, and stopped working the moment a command named two."""

    def test_should_clean_a_path_inside_a_command(self) -> None:
        line = ProgressLine.describe(tool(
            'Bash',
            'command=find /workspace/.worktrees/job/tree/frontend -type f'
            ', description=List files',
        ))

        self.assertEqual(line, 'running `find frontend -type f`')

    def test_should_clean_every_path_a_command_names(self) -> None:
        root = '/workspace/.worktrees/job/tree'
        line = ProgressLine.describe(tool(
            'Bash', f'command=cp {root}/a.py {root}/b.py',
        ))

        self.assertEqual(line, 'running `cp a.py b.py`')
        self.assertNotIn('workspace', line)

    def test_should_leave_a_command_with_no_paths_alone(self) -> None:
        self.assertEqual(
            ProgressLine.describe(tool(
                'Bash', 'command=git status && git log --oneline -5',
            )),
            'running `git status && git log --oneline -5`',
        )

    def test_should_read_only_the_first_argument(self) -> None:
        """A tool summary is `key=value, key=value`, and the first is
        reliably the interesting one."""
        line = ProgressLine.describe(tool(
            'Grep', 'pattern=TODO, path=/workspace/proj-1, output_mode=files',
        ))

        self.assertEqual(line, 'searching for `TODO`')

    def test_should_keep_a_long_detail_to_one_line(self) -> None:
        line = ProgressLine.describe(tool(
            'Bash', f'command=echo {"x" * 200}',
        ))

        self.assertLessEqual(len(line), MAX_DETAIL_CHARS + 20)
        self.assertTrue(line.endswith('…`'))


class SubjectTests(SimpleTestCase):
    def test_should_name_the_file_an_edit_changes_whatever_comes_first(self) -> None:
        self.assertEqual(
            ProgressLine.describe(tool('Edit', 'replace_all=False, file_path=src/a.py, old_string=x, new_string=y')),
            'editing `src/a.py`',
        )

    def test_should_keep_a_long_path_whole(self) -> None:
        path = 'frontend/src/features/auth/hooks/__tests__/use-idle-timeout-warning.spec.tsx'

        self.assertEqual(ProgressLine.describe(tool('Write', f'file_path={path}, content=x')), f'writing `{path}`')

    def test_should_not_split_a_value_that_holds_a_comma(self) -> None:
        self.assertEqual(
            ProgressLine.describe(tool('Grep', 'pattern=logout, signOut, path=src')),
            'searching for `logout, signOut`',
        )

    def test_should_still_cut_a_long_command_short(self) -> None:
        line = ProgressLine.describe(tool('Bash', 'command=' + 'x' * 200))

        self.assertTrue(line.endswith('…`'))


class LanguageServerTests(SimpleTestCase):
    def test_should_say_which_file_is_being_traced_through_the_language_server(self) -> None:
        self.assertEqual(
            ProgressLine.describe(tool('LSP', 'operation=findReferences, filePath=/workspace/.worktrees/job/tree/src/auth.ts')),
            'tracing `src/auth.ts`',
        )
