"""Starter code for an empty repository, chosen without a road map.

The same run as a road map's first commit — same CLI, same push, same
console — so what is worth holding here is the difference: that the
shape comes from the apprentice rather than from a definition, and
that the outcome lands on a row of its own.
"""

from __future__ import annotations

from pathlib import Path
from tempfile import mkdtemp
from unittest import mock

from django.test import TestCase

from apps.scaffolds.models import ProjectScaffold, ScaffoldState
from apps.scaffolds.definition import ScaffoldDefinition
from apps.scaffolds.services import ProjectScaffoldService, ScaffoldNotAvailable, ScaffoldRunner
from apps.github.models import GithubConnection
from apps.projects.models import Project, Specialization
from apps.users.models import CustomUser


class PlainScaffoldTestCase(TestCase):
    def setUp(self) -> None:
        self.user = CustomUser.objects.create_user(
            email='empty@example.com', password='x',
        )
        GithubConnection.objects.create(
            user=self.user,
            access_token='gho_live',
            github_user_id=9,
            github_username='empty',
        )
        self.project = Project.objects.create(
            user=self.user,
            name='Ledger',
            archetype='startup-senior',
            specialization=Specialization.FULLSTACK,
            setup_path='new',
            repo_full_name='empty/ledger',
        )


class ScaffoldRequestTests(PlainScaffoldTestCase):
    def test_should_record_the_shape_they_chose(self) -> None:
        scaffold = ProjectScaffoldService().request(
            project=self.project, project_type='backend',
        )

        self.assertEqual(scaffold.project_type, 'backend')
        self.assertEqual(scaffold.scaffold_state, ScaffoldState.PENDING)

    def test_should_record_the_backend_they_chose(self) -> None:
        scaffold = ProjectScaffoldService().request(
            project=self.project,
            project_type='fullstack',
            backend_framework='express',
        )

        self.assertEqual(scaffold.backend_framework, 'express')

    def test_should_default_a_backend_nobody_named(self) -> None:
        """Blank reaches the CLI as `--backend django`, because an
        unanswered framework is a prompt and a prompt is a run that
        writes nothing."""
        scaffold = ProjectScaffoldService().request(
            project=self.project, project_type='backend',
        )

        self.assertEqual(scaffold.backend_framework, 'django')

    def test_should_not_claim_a_backend_for_a_shape_with_none(
        self,
    ) -> None:
        scaffold = ProjectScaffoldService().request(
            project=self.project,
            project_type='frontend',
            backend_framework='express',
        )

        self.assertEqual(scaffold.backend_framework, '')

    def test_should_refuse_a_shape_the_cli_cannot_write(self) -> None:
        with self.assertRaises(ScaffoldNotAvailable):
            ProjectScaffoldService().request(
                project=self.project, project_type='mobile',
            )

    def test_should_refuse_a_backend_the_cli_cannot_write(self) -> None:
        with self.assertRaises(ScaffoldNotAvailable):
            ProjectScaffoldService().request(
                project=self.project,
                project_type='fullstack',
                backend_framework='rails',
            )

    def test_should_answer_a_second_ask_with_the_first(self) -> None:
        """A double-submitted form far more often than a change of
        mind, and a second write over a landed scaffold is neither."""
        first = ProjectScaffoldService().request(
            project=self.project, project_type='backend',
        )

        second = ProjectScaffoldService().request(
            project=self.project, project_type='frontend',
        )

        self.assertEqual(first.pk, second.pk)
        self.assertEqual(second.project_type, 'backend')
        self.assertEqual(ProjectScaffold.objects.count(), 1)


class WritesFirstCommitTests(PlainScaffoldTestCase):
    """Whose first commit this is — the question the setup panel asks.

    It decides whether to subscribe to the CLI's console at all, and
    the panel had been asking `is_from_blueprint`, so the road-map
    case is the one that must not regress.
    """

    def test_should_be_true_for_a_requested_scaffold(self) -> None:
        ProjectScaffoldService().request(
            project=self.project, project_type='fullstack',
        )
        self.project.refresh_from_db()

        self.assertTrue(ScaffoldRunner.writes_first_commit(self.project))

    def test_should_stay_true_once_the_commit_landed(self) -> None:
        """The console is worth reading after it finishes. A flag that
        went false at completion would take the finished log off the
        screen with it."""
        scaffold = ProjectScaffoldService().request(
            project=self.project, project_type='fullstack',
        )
        scaffold.mark_scaffold_ready()
        self.project.refresh_from_db()

        self.assertTrue(ScaffoldRunner.writes_first_commit(self.project))

    def test_should_be_false_for_a_project_that_brought_its_own_code(
        self,
    ) -> None:
        self.assertFalse(ScaffoldRunner.writes_first_commit(self.project))


class CommandBuildingTests(PlainScaffoldTestCase):
    """The argv handed to the CLI, built for real.

    Every other test here stubs `_write_scaffold`, which is the method
    that builds it — so a refactor that passed the wrong kind of
    definition into it broke both scaffold paths in production while
    the suite stayed green. These stub the sidecar instead, one seam
    lower, so the command itself is what is asserted.
    """

    def setUp(self) -> None:
        super().setUp()
        self.transport = mock.Mock()
        self.transport.scaffold = mock.Mock(
            return_value=[{'kind': 'done', 'ok': True}],
        )
        self.runner = ScaffoldRunner(
            transport=self.transport, workspace=Path(mkdtemp()),
        )
        self.console = mock.Mock()

    def _work(self) -> Path:
        """A work directory with the one output folder the CLI would
        have left in it — the runner counts them to tell a real run
        from one that stopped on a prompt."""
        work = Path(mkdtemp())
        (work / 'out' / 'written').mkdir(parents=True)
        return work

    def _argv(self) -> list[str]:
        return self.transport.scaffold.call_args.kwargs['argv']

    def test_should_build_the_command_for_a_chosen_shape(self) -> None:
        self.runner._write_scaffold(
            work=self._work(),
            name='harbour',
            definition=ScaffoldDefinition(project_types=('backend',)),
            console=self.console,
            project_type='backend',
        )

        argv = self._argv()
        self.assertEqual(argv[:3], ['blacksmith', 'init', 'harbour'])
        self.assertEqual(argv[argv.index('--type') + 1], 'backend')

    def test_should_give_the_cli_a_folder_name_it_can_make_a_venv_under(self) -> None:
        """A work trial's project is named "Trial: Applicant". Python will
        not make a virtual environment under a path holding a `:`, which
        failed every trial's scaffold half way through."""
        self.runner._write_scaffold(
            work=self._work(),
            name='Backend Engineering: tobisholanke+2',
            definition=ScaffoldDefinition(project_types=('backend',)),
            console=self.console,
            project_type='backend',
        )

        self.assertEqual(self._argv()[2], 'backend-engineering-tobisholanke2')

    def test_should_answer_every_flag_the_cli_would_ask_about(self) -> None:
        """An unanswered prompt makes the CLI exit zero having written
        nothing, which reads as success."""
        self.runner._write_scaffold(
            work=self._work(),
            name='harbour',
            definition=ScaffoldDefinition(project_types=('fullstack',)),
            console=self.console,
            project_type='fullstack',
        )

        argv = self._argv()
        for flag in ('--type', '-b', '-f', '-t', '--backend'):
            self.assertIn(flag, argv)

    def test_should_pass_the_backend_the_record_carries(self) -> None:
        """The framework is stored on the row, so what reaches the CLI
        has to be what they answered rather than the default."""
        self.runner._write_scaffold(
            work=self._work(),
            name='harbour',
            definition=ScaffoldDefinition(project_types=('fullstack',)),
            console=self.console,
            project_type='fullstack',
            backend_framework='express',
        )

        argv = self._argv()
        self.assertEqual(argv[argv.index('--backend') + 1], 'express')


class PlainScaffoldRunTests(PlainScaffoldTestCase):
    def setUp(self) -> None:
        super().setUp()
        self.scaffold = ProjectScaffoldService().request(
            project=self.project, project_type='backend',
        )
        self._patch(
            'apps.github.services.GithubConnectionTokenService.fresh_token',
            mock.Mock(return_value='gho_fresh'),
        )
        self.transport = mock.Mock()
        self.git = mock.Mock()
        self.readme = mock.Mock()
        for target, double in (
            ('ScaffoldRunner._git', self.git),
            ('ScaffoldRunner._write_readme', self.readme),
            ('ScaffoldRunner._copy_into', mock.Mock()),
        ):
            self._patch(
                f'apps.scaffolds.services.scaffold_runner.{target}', double,
            )
        self.written = mock.Mock(
            return_value=Path('/workspace/scaffold/x/out/ledger'),
        )
        self._patch(
            'apps.scaffolds.services.scaffold_runner.ScaffoldRunner'
            '._write_scaffold',
            self.written,
        )

    def _patch(self, target, double) -> None:
        patcher = mock.patch(target, double)
        patcher.start()
        self.addCleanup(patcher.stop)

    def _run(self):
        return ScaffoldRunner(transport=self.transport).run(self.scaffold)

    def test_should_mark_the_scaffold_ready_once_it_is_pushed(self) -> None:
        outcome = self._run()

        self.scaffold.refresh_from_db()
        self.assertTrue(outcome.ok)
        self.assertEqual(self.scaffold.scaffold_state, ScaffoldState.READY)

    def test_should_build_the_cli_command_from_their_own_shape(self) -> None:
        """There is no road map to take it from — the shape is the
        whole of what they answered."""
        self._run()

        self.assertEqual(
            self.written.call_args.kwargs['project_type'], 'backend',
        )

    def test_should_write_a_readme_describing_what_was_built(self) -> None:
        """The CLI writes none, so without this the first file anybody
        opens is GitHub's stub: the repository's own name on a line by
        itself. Not a blueprint-only courtesy — every project the CLI
        scaffolds goes through this same run."""
        self._run()

        written = self.readme.call_args.kwargs['readme']
        self.assertIn('# Ledger', written)
        self.assertIn('## What this is built with', written)
        self.assertIn('Django', written)
        self.assertIn('blacksmith dev', written)
        # A backend-only project has neither.
        self.assertNotIn('frontend/', written)
        self.assertNotIn('blacksmith sync', written)

    def test_should_write_a_readme_naming_the_backend_they_picked(
        self,
    ) -> None:
        """The README is read a year after the run, so it follows the
        answer rather than the CLI's default. The command and the
        README take the framework from the same field for that reason
        — one describing Django over an Express tree is worse than
        none."""
        ProjectScaffold.objects.filter(pk=self.scaffold.pk).update(
            project_type='fullstack', backend_framework='express',
        )
        self.scaffold.refresh_from_db()

        self._run()

        written = self.readme.call_args.kwargs['readme']
        self.assertIn('Express', written)
        self.assertIn('prisma/schema.prisma', written)
        self.assertNotIn('Django', written)

    def test_should_record_a_failure_rather_than_raise(self) -> None:
        import subprocess

        self.git.side_effect = subprocess.SubprocessError('remote rejected')

        outcome = self._run()

        self.scaffold.refresh_from_db()
        self.assertFalse(outcome.ok)
        self.assertEqual(self.scaffold.scaffold_state, ScaffoldState.FAILED)
        self.assertEqual(self.scaffold.scaffold_error, 'push_failed')

    def test_should_be_picked_up_by_the_sandbox_build(self) -> None:
        """`run_if_pending` is what the sandbox build asks before it
        clones, and it has to answer for this kind of request too."""
        outcome = ScaffoldRunner.run_if_pending(self.project)

        self.assertIsNotNone(outcome)
        self.assertTrue(outcome.ok)

    def test_should_leave_an_ordinary_project_alone(self) -> None:
        ordinary = Project.objects.create(
            user=self.user,
            name='Theirs already',
            archetype='startup-senior',
            specialization=Specialization.BACKEND,
            setup_path='existing',
            repo_full_name='empty/theirs',
        )

        self.assertIsNone(ScaffoldRunner.run_if_pending(ordinary))

    def test_should_wait_rather_than_fail_without_a_repository(self) -> None:
        self.project.repo_full_name = ''
        self.project.save(update_fields=['repo_full_name'])

        self.assertIsNone(ScaffoldRunner.run_if_pending(self.project))
