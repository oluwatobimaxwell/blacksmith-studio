"""`github/` — the hardening, the anchors, and the recovery paths."""

from __future__ import annotations

from pathlib import Path
from types import SimpleNamespace
from unittest.mock import patch

from django.test import SimpleTestCase

from services.developer.github.anchors import Anchors
from services.developer.github.manager import (
    GithubManager,
    RepoUnavailable,
)
from services.developer.github.pull_requests import PullRequests
from services.developer.github.repository import GitError, Repository


class RepositoryTests(SimpleTestCase):
    def setUp(self) -> None:
        self.repo = Repository(Path('/workspace/abc'))

    def test_should_harden_every_invocation(self) -> None:
        argv = self.repo._argv('rev-parse', 'HEAD')

        for flag in Repository.SAFE_CONFIG:
            self.assertIn(flag, argv)
        self.assertEqual(argv[-4:], ['-C', '/workspace/abc',
                                     'rev-parse', 'HEAD'])

    def test_should_read_the_branch_the_checkout_is_on(self) -> None:
        with patch.object(
            Repository, '_run',
            return_value=SimpleNamespace(returncode=0, stdout=b'main\n'),
        ):
            self.assertEqual(self.repo.head_branch(), 'main')

    def test_should_answer_nothing_for_a_detached_checkout(self) -> None:
        """`--abbrev-ref` answers the literal string `HEAD` when there
        is no branch, which is not a branch name and must never be
        shown as one. Worktrees pinned to a ref are exactly this."""
        with patch.object(
            Repository, '_run',
            return_value=SimpleNamespace(returncode=0, stdout=b'HEAD\n'),
        ):
            self.assertEqual(self.repo.head_branch(), '')

    def test_should_answer_nothing_when_git_cannot_say(self) -> None:
        with patch.object(
            Repository, '_run',
            return_value=SimpleNamespace(returncode=128, stdout=b''),
        ):
            self.assertEqual(self.repo.head_branch(), '')

    def test_should_not_locate_a_clone_that_does_not_exist_yet(self) -> None:
        """`clone` names its destination as an argument — passing `-C`
        would point git at a directory it is about to create."""
        argv = self.repo._argv('clone', 'url', at_path=False)

        self.assertNotIn('-C', argv)

    def test_should_strip_the_environment_it_hands_git(self) -> None:
        with patch.dict(
            'os.environ',
            {'PATH': '/bin', 'GITHUB_TOKEN': 'secret',
             'AWS_SECRET_ACCESS_KEY': 'secret', 'GIT_ASKPASS': 'x'},
            clear=True,
        ):
            env = Repository.env()

        self.assertEqual(env['PATH'], '/bin')
        self.assertNotIn('GITHUB_TOKEN', env)
        self.assertNotIn('AWS_SECRET_ACCESS_KEY', env)
        self.assertNotIn('GIT_ASKPASS', env)
        self.assertEqual(env['GIT_TERMINAL_PROMPT'], '0')

    def test_should_clone_whole(self) -> None:
        """Shallow or single-branch cannot answer what a review asks."""
        with patch.object(Repository, '_run') as run, \
                patch.object(Path, 'mkdir'):
            self.repo.clone('https://host/repo.git')

        argv = run.call_args.args[0]
        self.assertIn('--no-single-branch', argv)
        self.assertNotIn('--depth=1', argv)
        self.assertFalse([a for a in argv if a.startswith('--depth')])

    def test_should_widen_a_pinned_refspec_before_fetching(self) -> None:
        """Checkouts made with `--single-branch` keep a refspec no
        fetch widens on its own."""
        with patch.object(Repository, '_run') as run:
            self.repo.refresh('https://host/repo.git')

        commands = [' '.join(call.args[0]) for call in run.call_args_list]
        widen = next(i for i, c in enumerate(commands)
                     if 'set-branches origin *' in c)
        fetch = next(i for i, c in enumerate(commands) if 'fetch' in c)
        self.assertLess(widen, fetch)

    def test_should_not_shorten_history_on_refresh(self) -> None:
        """`--depth` on a whole clone shortens as readily as it
        deepens, so a refresh carrying it would undo every clone."""
        with patch.object(Repository, '_run') as run:
            self.repo.refresh('https://host/repo.git')

        for call in run.call_args_list:
            self.assertFalse(
                [a for a in call.args[0] if a.startswith('--depth')],
            )

    def test_should_report_git_failures_with_the_reason_git_gave(
        self,
    ) -> None:
        import subprocess

        failure = subprocess.CalledProcessError(
            128, 'git', stderr=b'fatal: Authentication failed',
        )
        with patch.object(Repository, '_run', side_effect=failure):
            with self.assertRaises(GitError) as caught:
                self.repo.refresh('https://host/repo.git')

        self.assertIn('Authentication failed', str(caught.exception))

    def test_should_keep_the_credential_out_of_the_reason_it_reports(
        self,
    ) -> None:
        """Git echoes the remote it was handed when it cannot reach
        it, and the remote is where the token lives. `GitError`
        messages are read into logs, so the token comes out here
        rather than at each place one is written."""
        import subprocess

        failure = subprocess.CalledProcessError(
            128, 'git',
            stderr=(
                b"fatal: unable to access 'https://x-access-token:"
                b"ghs_live_secret@github.com/owner/repo.git/': 403"
            ),
        )
        with patch.object(Repository, '_run', side_effect=failure):
            with self.assertRaises(GitError) as caught:
                self.repo.refresh('https://host/repo.git')

        message = str(caught.exception)
        self.assertNotIn('ghs_live_secret', message)
        self.assertIn('https://github.com/owner/repo.git', message)

    def test_should_report_nothing_removed_when_there_was_nothing(
        self,
    ) -> None:
        self.assertFalse(Repository(Path('/workspace/missing')).remove())


class AnchorsTests(SimpleTestCase):
    PATCH = '@@ -1,3 +1,4 @@\n ctx\n+one\n+two\n ctx\n-gone\n'

    def test_should_anchor_on_every_line_the_diff_shows(self) -> None:
        """GitHub takes a comment on an unchanged context line as
        readily as on an added one; only a removed line has no new
        side to point at."""
        self.assertEqual(Anchors().lines(self.PATCH), {1, 2, 3, 4})

    def test_should_count_only_written_lines_as_changed(self) -> None:
        """The incremental filter asks what a push moved, and an
        untouched context line would count code nobody changed."""
        self.assertEqual(Anchors().added(self.PATCH), {2, 3})

    def test_should_have_no_anchors_for_a_file_with_no_patch(self) -> None:
        """Binaries and files too large for GitHub to inline."""
        self.assertEqual(Anchors().lines(None), set())

    def test_should_lose_one_file_not_the_review_on_a_bad_patch(
        self,
    ) -> None:
        self.assertEqual(Anchors().lines('@@ -1,3 +1,99 @@\n+broken\n'),
                         set())

    def test_should_map_each_file_to_its_own_anchors(self) -> None:
        mapping = Anchors().of([
            _File('a.py', self.PATCH), _File('logo.png', None),
        ])

        self.assertEqual(
            mapping, {'a.py': {1, 2, 3, 4}, 'logo.png': set()},
        )

    def test_should_map_changed_lines_with_the_stricter_cut(self) -> None:
        mapping = Anchors().changed([_File('a.py', self.PATCH)])

        self.assertEqual(mapping, {'a.py': {2, 3}})


class _File:
    def __init__(self, path, patch):
        self.path, self.patch = path, patch


class SelfReviewTests(SimpleTestCase):
    def test_should_recognise_github_refusing_our_own_verdict(self) -> None:
        self.assertTrue(PullRequests._is_self_review(
            Exception('You cannot approve your own pull request'),
        ))

    def test_should_not_mistake_a_real_validation_error_for_it(self) -> None:
        self.assertFalse(PullRequests._is_self_review(
            Exception('line must be part of the diff'),
        ))


class _Project:
    id = 'abc'
    pk = 'abc'
    repo_full_name = 'owner/repo'
    github_installation_id = 1


class _Credential:
    source = type('S', (), {'value': 'app'})()
    identity = 'app'

    @staticmethod
    def authenticated_url(name):
        return f'https://token@github.com/{name}.git'


class _Registry:
    @staticmethod
    def resolve(**_):
        return _Credential()


class _Repo:
    """Stands in for a checkout. Records what was asked of it."""

    def __init__(self, *, exists=False, refresh_fails=False,
                 head_fails=0, empty=False, clone_fails='') -> None:
        self.exists = exists
        self._refresh_fails = refresh_fails
        self._head_fails = head_fails
        self._empty = empty
        self._clone_fails = clone_fails
        self.calls: list[str] = []

    def refresh(self, url):
        self.calls.append('refresh')
        if self._refresh_fails:
            raise GitError('boom')

    def clone(self, url):
        self.calls.append('clone')
        if self._clone_fails:
            raise GitError(self._clone_fails)

    def head_sha(self):
        self.calls.append('head')
        if self._head_fails:
            self._head_fails -= 1
            raise GitError('no HEAD')
        return 'deadbeef'

    def is_empty(self):
        return self._empty

    def remove(self):
        self.calls.append('remove')
        return True


class GithubManagerTests(SimpleTestCase):
    """Nothing is injected, so the collaborators are patched where the
    manager reaches for them."""

    def _manager(self, repo, *, registry=None, user=None):
        patcher = patch(
            'services.developer.github.manager.Repository',
            return_value=repo,
        )
        patcher.start()
        self.addCleanup(patcher.stop)

        credentials = patch(
            'services.developer.github.manager.CredentialRegistry',
            return_value=registry or _Registry(),
        )
        credentials.start()
        self.addCleanup(credentials.stop)

        pulls = patch(
            'services.developer.github.manager.PullRequests',
        )
        pulls.start()
        self.addCleanup(pulls.stop)

        return GithubManager(_Project(), user=user)

    def test_should_refuse_a_project_with_no_repo_connected(self) -> None:
        project = _Project()
        project.repo_full_name = ''

        with patch(
            'services.developer.github.manager.PullRequests',
        ), patch(
            'services.developer.github.manager.CredentialRegistry',
        ):
            manager = GithubManager(project)

        with self.assertRaises(RepoUnavailable):
            manager.ensure_repo(Path('/workspace/abc'))

    def test_should_refresh_a_checkout_that_is_already_there(self) -> None:
        repo = _Repo(exists=True)

        sha = self._manager(repo).ensure_repo(Path('/workspace/abc'))

        self.assertEqual(sha, 'deadbeef')
        self.assertIn('refresh', repo.calls)
        self.assertNotIn('clone', repo.calls)

    def test_should_reclone_a_checkout_that_cannot_be_salvaged(self) -> None:
        """An interrupted clone fails every command it is given from
        then on; wiping is the only exit."""
        repo = _Repo(exists=True, refresh_fails=True)

        sha = self._manager(repo).ensure_repo(Path('/workspace/abc'))

        self.assertEqual(sha, 'deadbeef')
        self.assertEqual(repo.calls[:2], ['refresh', 'remove'])
        self.assertIn('clone', repo.calls)

    def test_should_retry_a_clone_that_left_no_resolvable_head(self) -> None:
        repo = _Repo(head_fails=1)

        sha = self._manager(repo).ensure_repo(Path('/workspace/abc'))

        self.assertEqual(sha, 'deadbeef')
        self.assertEqual(repo.calls.count('clone'), 2)

    def test_should_say_so_when_the_repository_has_no_commits(self) -> None:
        """Re-cloning never fixes an empty repo, so it is named
        rather than retried."""
        repo = _Repo(head_fails=2, empty=True)

        with self.assertRaises(RepoUnavailable) as caught:
            self._manager(repo).ensure_repo(Path('/workspace/abc'))

        self.assertIn('no commits yet', str(caught.exception))
        self.assertEqual(repo.calls.count('clone'), 1)

    def test_should_surface_a_missing_credential_as_unavailable(
        self,
    ) -> None:
        from apps.github.credentials import (
            CredentialPurpose,
            NoCredentialAvailable,
        )

        class _Empty:
            @staticmethod
            def resolve(**_):
                raise NoCredentialAvailable(
                    project=_Project(),
                    purpose=CredentialPurpose.BACKGROUND,
                    attempts=[],
                )

        manager = self._manager(_Repo(), registry=_Empty())

        with self.assertRaises(RepoUnavailable) as caught:
            manager.ensure_repo(Path('/workspace/abc'))

        # The chain's own message goes to the log. What comes out here
        # is written onto the project's row, where a banner and the
        # setup step read it — so it names no provider, no outcome
        # slug and no project id.
        message = str(caught.exception)
        self.assertNotIn('UserOAuthProvider', message)
        self.assertNotIn('preflight_failed', message)
        self.assertNotIn('No GitHub credential could serve', message)
        self.assertIn('GitHub is not connected', message)

    def test_should_not_repeat_gits_own_words_to_a_reader(self) -> None:
        """A clone git refuses used to arrive on the row verbatim,
        remote URL and all."""
        repo = _Repo(clone_fails=(
            "git clone failed: fatal: unable to access "
            "'https://github.com/owner/repo.git/': 403"
        ))

        with self.assertRaises(RepoUnavailable) as caught:
            self._manager(repo).ensure_repo(Path('/workspace/abc'))

        self.assertEqual(str(caught.exception),
                         GithubManager.COULD_NOT_PREPARE)


class ActorTests(SimpleTestCase):
    """Whose credential gets used, and therefore whose permissions
    apply and whose name the work lands under."""

    def _resolved(self, user):
        seen = {}

        class _Watching:
            @staticmethod
            def resolve(**kwargs):
                seen.update(kwargs)
                return _Credential()

        with patch(
            'services.developer.github.manager.Repository',
            return_value=_Repo(exists=True),
        ), patch(
            'services.developer.github.manager.CredentialRegistry',
            return_value=_Watching(),
        ), patch(
            'services.developer.github.manager.PullRequests',
        ):
            GithubManager(_Project(), user=user).ensure_repo(
                Path('/workspace/abc'),
            )
        return seen

    def test_should_work_as_the_person_who_asked(self) -> None:
        """Their OAuth is tried first, so their GitHub permissions are
        the ones that apply."""
        from apps.github.credentials import CredentialPurpose

        user = object()
        seen = self._resolved(user)

        self.assertIs(seen['actor'], user)
        self.assertIs(seen['purpose'], CredentialPurpose.USER_ACTION)

    def test_should_work_unattended_when_nobody_asked(self) -> None:
        """No user means no OAuth to fall back to, so the App install
        is all there is."""
        from apps.github.credentials import CredentialPurpose

        seen = self._resolved(None)

        self.assertIsNone(seen['actor'])
        self.assertIs(seen['purpose'], CredentialPurpose.BACKGROUND)
