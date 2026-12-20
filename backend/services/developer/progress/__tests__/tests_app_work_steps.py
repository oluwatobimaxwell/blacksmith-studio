"""Which app each step of a run is on: named by its path, or where the shell's last `cd` left it."""

from __future__ import annotations

from django.test import SimpleTestCase

from services.developer.progress.app_work_steps import AppWorkSteps

APP = '/workspace/.worktrees/apps/acme.savings'
TREE = '/workspace/.worktrees/job/tree'


def _command(text: str) -> dict:
    return {'kind': 'tool', 'name': 'Bash', 'summary': f'command={text}'}


class AppWorkStepsTests(SimpleTestCase):
    def setUp(self) -> None:
        self.steps = AppWorkSteps()

    def _app_of(self, event: dict) -> str:
        step = self.steps.of(event, 'a line')
        return step['id'] if step else ''

    def test_should_put_a_file_in_an_apps_folder_on_the_app(self) -> None:
        edit = {'kind': 'tool', 'name': 'Edit', 'path': f'{APP}/ui/app.tsx', 'summary': f'file_path={APP}/ui/app.tsx'}

        self.assertEqual(self._app_of(edit), 'acme.savings')

    def test_should_put_a_command_run_after_cd_into_the_app_on_the_app(self) -> None:
        self._app_of(_command(f'cd {APP} && ls'))

        self.assertEqual(self._app_of(_command('npm run build')), 'acme.savings')
        self.assertEqual(self._app_of(_command('cd ui && ls')), 'acme.savings')

    def test_should_leave_commands_out_once_the_shell_moves_back_to_the_repository(self) -> None:
        self._app_of(_command(f'cd {APP}'))
        self._app_of(_command(f'cd {TREE}'))

        self.assertEqual(self._app_of(_command('git status')), '')

    def test_should_leave_commands_out_once_a_relative_cd_leaves_the_app(self) -> None:
        self._app_of(_command(f'cd {APP}'))
        self._app_of(_command('cd ..'))

        self.assertEqual(self._app_of(_command('ls')), '')

    def test_should_follow_a_relative_cd_within_the_app(self) -> None:
        self._app_of(_command(f'cd {APP}/ui'))

        self.assertEqual(self._app_of(_command('cd .. && npm run build')), 'acme.savings')

    def test_should_treat_commands_as_ordinary_work_where_the_shell_cannot_be_told(self) -> None:
        self._app_of(_command(f'cd {APP}'))
        self._app_of(_command('cd "$OLDPWD"'))

        self.assertEqual(self._app_of(_command('ls')), '')

    def test_should_put_the_apps_kit_on_the_app_worked_on_last(self) -> None:
        self.assertEqual(self._app_of(_command('blacksmith-apps help')), '')
        self._app_of({'kind': 'tool', 'name': 'Read', 'path': f'{APP}/manifest.json', 'summary': ''})

        self.assertEqual(self._app_of(_command('blacksmith-apps help')), 'acme.savings')

    def test_should_leave_the_repositorys_files_out(self) -> None:
        read = {'kind': 'tool', 'name': 'Read', 'path': f'{TREE}/src/app.py', 'summary': f'file_path={TREE}/src/app.py'}

        self.assertEqual(self._app_of(read), '')
