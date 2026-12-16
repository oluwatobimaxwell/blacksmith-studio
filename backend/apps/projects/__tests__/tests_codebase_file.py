"""Reading a repository for a browser.

The reads themselves are the agents' own, so what is worth holding
here is everything the browser envelope adds: the caps that differ
because a person scrolls and a context window does not, the refusals
that must not silently become a truncated file, and the traversal
guard, which is the one thing on this path that turns a query
parameter into a filesystem read.
"""

from __future__ import annotations

import base64
import os
import tempfile
from pathlib import Path
from unittest.mock import patch

from django.test import TestCase
from rest_framework.test import APITestCase

from apps.projects.models import (
    Archetype,
    Project,
    SetupPath,
    Specialization,
)
from apps.projects.services import CodebaseFileService, CodebaseReadError
from apps.projects.services.codebase_file_service import (
    MAX_BYTES,
    MAX_IMAGE_BYTES,
    MAX_LINES,
)
from apps.users.models import CustomUser


def _seed(email: str = 'owner@example.com') -> tuple[CustomUser, Project]:
    user = CustomUser.objects.create_user(
        email=email, password='x', first_name='O',
    )
    project = Project.objects.create(
        user=user, name='Atlas',
        archetype=Archetype.STARTUP_SENIOR,
        specialization=Specialization.FULLSTACK,
        setup_path=SetupPath.NEW,
        repo_full_name='o/atlas',
        github_installation_id=42,
    )
    return user, project


class CodebaseFileTestCase(TestCase):
    """A fake clone on disk, and the workspace root pointed at it.

    `patch.object` on `_WORKSPACE_ROOT` rather than `importlib.reload`,
    which rebinds `CodebaseUnavailable` and breaks the `isinstance`
    check in the resolver for the rest of the run — see the note in
    `tests_codebase_access.py`.
    """

    def setUp(self) -> None:
        self.user, self.project = _seed()
        self.service = CodebaseFileService()
        self._tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self._tmp.cleanup)
        self.clone = Path(self._tmp.name) / str(self.project.id)
        (self.clone / '.git').mkdir(parents=True)

        from apps.projects.services import codebase_locator as _resolver
        patcher = patch.object(
            _resolver, '_WORKSPACE_ROOT', Path(self._tmp.name),
        )
        patcher.start()
        self.addCleanup(patcher.stop)

    def write(self, relative: str, content: str = 'x\n') -> Path:
        path = self.clone / relative
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(content)
        return path

    def list_dir(self, path: str = ''):
        return self.service.list_dir(
            project=self.project, user=self.user, path=path,
        )

    def read_file(self, path: str):
        return self.service.read_file(
            project=self.project, user=self.user, path=path,
        )


class ListingTests(CodebaseFileTestCase):
    def test_should_list_one_folder_with_directories_first(self) -> None:
        self.write('README.md')
        self.write('backend/manage.py')
        self.write('frontend/index.html')

        listing = self.list_dir()

        self.assertEqual(
            [(e.name, e.type) for e in listing.entries],
            [('backend', 'dir'), ('frontend', 'dir'), ('README.md', 'file')],
        )

    def test_should_list_a_folder_somebody_opened(self) -> None:
        self.write('backend/manage.py')
        self.write('backend/apps/bookings/models.py')

        listing = self.list_dir('backend')

        self.assertEqual(listing.path, 'backend')
        self.assertEqual(
            {e.name for e in listing.entries}, {'apps', 'manage.py'},
        )

    def test_should_leave_out_what_nobody_scrolls(self) -> None:
        self.write('node_modules/left-pad/index.js')
        self.write('__pycache__/app.cpython-312.pyc')
        self.write('dist/bundle.js')
        self.write('src/app.py')

        names = {e.name for e in self.list_dir().entries}

        self.assertEqual(names, {'src'})

    def test_should_show_the_hidden_files_that_are_project_files(self) -> None:
        # `.github/workflows` is where the deployment sprint's work
        # lands and `.env.example` is what says which variables to
        # set. Hiding them made the tree a different shape from the
        # checkout it claims to be.
        self.write('.github/workflows/deploy.yml')
        self.write('.env.example')
        self.write('.gitignore')
        self.write('.dockerignore')

        names = {e.name for e in self.list_dir().entries}

        self.assertEqual(
            names,
            {'.github', '.env.example', '.gitignore', '.dockerignore'},
        )

    def test_should_open_a_hidden_directory_like_any_other(self) -> None:
        self.write('.github/workflows/deploy.yml')

        listing = self.list_dir('.github/workflows')

        self.assertEqual([e.name for e in listing.entries], ['deploy.yml'])

    def test_should_never_show_the_git_directory(self) -> None:
        # Not a matter of taste, unlike the rest of the list:
        # `refresh()` writes the remote as
        # `https://x-access-token:<token>@github.com/...`, so
        # `.git/config` holds a live installation credential.
        self.write('.git/config', '[remote "origin"]\n')

        names = {e.name for e in self.list_dir().entries}

        self.assertNotIn('.git', names)

    def test_should_refuse_to_read_inside_a_directory_it_does_not_show(
        self,
    ) -> None:
        # Leaving it out of the listing is a curtain, not a lock. The
        # path is guessable and the token is in a file with a name
        # everybody knows, so the rule has to hold on the way in.
        self.write('.git/config', 'url = https://x-access-token:ghs_x@e/r\n')
        self.write('node_modules/left-pad/index.js')

        for attempt in ('.git/config', '.git', 'node_modules/left-pad'):
            with self.assertRaises(CodebaseReadError, msg=attempt) as caught:
                self.read_file(attempt)
            self.assertEqual(caught.exception.reason, 'not_found', msg=attempt)

    def test_should_refuse_to_list_a_directory_it_does_not_show(self) -> None:
        self.write('.git/refs/heads/main', 'abc\n')

        with self.assertRaises(CodebaseReadError) as caught:
            self.list_dir('.git/refs')

        self.assertEqual(caught.exception.reason, 'not_found')

    def test_should_show_a_static_folder_because_it_is_source(self) -> None:
        # The agents skip it as output. In a Django project it is
        # where the apprentice's own CSS lives.
        self.write('static/css/site.css')

        names = {e.name for e in self.list_dir().entries}

        self.assertIn('static', names)

    def test_should_say_when_a_folder_was_cut_short(self) -> None:
        from apps.projects.services.codebase_file_service import MAX_ENTRIES

        for i in range(MAX_ENTRIES + 5):
            self.write(f'many/file{i:05d}.txt')

        listing = self.list_dir('many')

        self.assertEqual(len(listing.entries), MAX_ENTRIES)
        self.assertTrue(listing.truncated)

    def test_should_refuse_a_file_asked_for_as_a_folder(self) -> None:
        self.write('README.md')

        with self.assertRaises(CodebaseReadError) as caught:
            self.list_dir('README.md')

        self.assertEqual(caught.exception.reason, 'not_a_directory')


class ReadingTests(CodebaseFileTestCase):
    def test_should_return_the_whole_file(self) -> None:
        self.write('src/app.py', 'print("hello")\nprint("world")\n')

        result = self.read_file('src/app.py')

        self.assertEqual(result.content, 'print("hello")\nprint("world")\n')
        self.assertEqual(result.path, 'src/app.py')
        self.assertEqual(result.lines, 3)

    def test_should_refuse_a_file_too_big_rather_than_cut_it(self) -> None:
        # The whole reason this is not `ReadFileTool`, which stops at
        # 8,000 characters and appends a notice. Two thirds of a file
        # with no mark where it stops is worse than a refusal.
        self.write('big.txt', 'a' * (MAX_BYTES + 1))

        with self.assertRaises(CodebaseReadError) as caught:
            self.read_file('big.txt')

        self.assertEqual(caught.exception.reason, 'too_large')

    def test_should_refuse_a_file_with_too_many_lines(self) -> None:
        # Bytes alone would let this through, and `CodeViewer` builds
        # a node per line.
        self.write('long.csv', 'a\n' * (MAX_LINES + 1))

        with self.assertRaises(CodebaseReadError) as caught:
            self.read_file('long.csv')

        self.assertEqual(caught.exception.reason, 'too_long')

    def test_should_refuse_something_that_is_not_text(self) -> None:
        path = self.clone / 'font.woff2'
        path.write_bytes(b'wOF2\x00\x01\x00\x00')

        with self.assertRaises(CodebaseReadError) as caught:
            self.read_file('font.woff2')

        self.assertEqual(caught.exception.reason, 'binary')

    def test_should_send_an_image_as_base64_with_its_type(self) -> None:
        png = b'\x89PNG\r\n\x1a\n\x00\x00\x00\rIHDR'
        (self.clone / 'logo.PNG').write_bytes(png)

        result = self.read_file('logo.PNG')

        self.assertEqual((result.encoding, result.media_type), ('base64', 'image/png'))
        self.assertEqual(base64.b64decode(result.content), png)

    def test_should_let_an_image_be_bigger_than_text_but_not_without_end(self) -> None:
        (self.clone / 'photo.jpg').write_bytes(b'\xff' * (MAX_BYTES + 1))
        (self.clone / 'huge.jpg').write_bytes(b'\xff' * (MAX_IMAGE_BYTES + 1))

        self.assertEqual(self.read_file('photo.jpg').media_type, 'image/jpeg')
        with self.assertRaises(CodebaseReadError) as caught:
            self.read_file('huge.jpg')
        self.assertEqual(caught.exception.reason, 'too_large')

    def test_should_send_text_as_text(self) -> None:
        self.write('src/app.py', 'x = 1\n')

        result = self.read_file('src/app.py')

        self.assertEqual((result.encoding, result.media_type), ('utf-8', None))

    def test_should_survive_a_file_that_is_not_valid_utf8(self) -> None:
        # Latin-1 in a source file is somebody's accented name, not a
        # reason to refuse the file.
        path = self.clone / 'names.txt'
        path.write_bytes('Ada\xe9\n'.encode('latin-1'))

        result = self.read_file('names.txt')

        self.assertIn('Ada', result.content)

    def test_should_refuse_a_folder_asked_for_as_a_file(self) -> None:
        self.write('src/app.py')

        with self.assertRaises(CodebaseReadError) as caught:
            self.read_file('src')

        self.assertEqual(caught.exception.reason, 'is_a_directory')

    def test_should_answer_nothing_for_a_path_that_is_not_there(self) -> None:
        with self.assertRaises(CodebaseReadError) as caught:
            self.read_file('nope.py')

        self.assertEqual(caught.exception.reason, 'not_found')


class StayingInsideTheRepositoryTests(CodebaseFileTestCase):
    """The one place a query parameter becomes a filesystem read."""

    def test_should_refuse_every_way_out_of_the_root(self) -> None:
        # Asserted as exactly `outside_repository` rather than "some
        # error": a path that climbs out and then misses would refuse
        # as `not_found` too, and a test accepting either would still
        # pass with the guard deleted.
        outside = Path(self._tmp.name) / 'secret.txt'
        outside.write_text('not yours\n')

        for attempt in (
            '../secret.txt',
            '../../etc/passwd',
            'src/../../secret.txt',
        ):
            with self.assertRaises(CodebaseReadError, msg=attempt) as caught:
                self.read_file(attempt)
            self.assertEqual(
                caught.exception.reason, 'outside_repository', msg=attempt,
            )

    def test_should_read_an_absolute_path_as_one_inside_the_repository(
        self,
    ) -> None:
        # `/etc/passwd` loses its leading slash and becomes
        # `etc/passwd` *within* the clone, which is a path that does
        # not exist rather than one that escapes. Worth pinning: it
        # is the one traversal shape the guard never sees.
        with self.assertRaises(CodebaseReadError) as caught:
            self.read_file('/etc/passwd')

        self.assertEqual(caught.exception.reason, 'not_found')

    def test_should_refuse_a_symlink_pointing_out(self) -> None:
        outside = Path(self._tmp.name) / 'secret.txt'
        outside.write_text('not yours\n')
        os.symlink(outside, self.clone / 'link.txt')

        with self.assertRaises(CodebaseReadError) as caught:
            self.read_file('link.txt')

        self.assertEqual(caught.exception.reason, 'outside_repository')


class NoCheckoutTests(TestCase):
    """The three reasons there is nothing to read, which the page
    turns into three different next steps."""

    def setUp(self) -> None:
        self.user, self.project = _seed()
        self.service = CodebaseFileService()

    def _read(self):
        return self.service.list_dir(
            project=self.project, user=self.user, path='',
        )

    def test_should_say_when_no_repository_is_connected(self) -> None:
        self.project.repo_full_name = ''
        self.project.save(update_fields=['repo_full_name'])

        with self.assertRaises(CodebaseReadError) as caught:
            self._read()

        self.assertEqual(caught.exception.reason, 'no_repo_connected')

    def test_should_say_when_the_app_is_not_installed(self) -> None:
        self.project.github_installation_id = None
        self.project.save(update_fields=['github_installation_id'])

        with self.assertRaises(CodebaseReadError) as caught:
            self._read()

        self.assertEqual(caught.exception.reason, 'github_app_not_installed')

    def test_should_ask_for_a_clone_when_there_is_not_one(self) -> None:
        # And say so rather than answering with an empty repository,
        # which reads as a project with no code in it.
        from apps.projects.services import codebase_locator as _resolver

        with tempfile.TemporaryDirectory() as ws:
            with patch.object(_resolver, '_WORKSPACE_ROOT', Path(ws)):
                with patch.object(
                    _resolver.CodebaseLocator, '_kick_build',
                    lambda project: None,
                ):
                    with self.assertRaises(CodebaseReadError) as caught:
                        self._read()

        self.assertEqual(caught.exception.reason, 'sandbox_not_built_yet')


class CodebaseApiTests(APITestCase):
    def setUp(self) -> None:
        self.user, self.project = _seed()
        self.client.force_authenticate(self.user)
        self._tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self._tmp.cleanup)
        clone = Path(self._tmp.name) / str(self.project.id)
        (clone / '.git').mkdir(parents=True)
        (clone / 'README.md').write_text('# Atlas\n')
        (clone / 'src').mkdir()
        (clone / 'src' / 'app.py').write_text('print("hi")\n')

        from apps.projects.services import codebase_locator as _resolver
        patcher = patch.object(
            _resolver, '_WORKSPACE_ROOT', Path(self._tmp.name),
        )
        patcher.start()
        self.addCleanup(patcher.stop)

    def entries(self, path: str = ''):
        return self.client.get(
            f'/api/projects/{self.project.id}/codebase/entries/',
            {'path': path},
        )

    def file(self, path: str):
        return self.client.get(
            f'/api/projects/{self.project.id}/codebase/file/', {'path': path},
        )

    def test_should_serve_a_folder(self) -> None:
        response = self.entries()

        self.assertEqual(response.status_code, 200)
        self.assertEqual(
            [e['name'] for e in response.json()['entries']],
            ['src', 'README.md'],
        )

    def test_should_serve_a_file(self) -> None:
        response = self.file('src/app.py')

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json()['content'], 'print("hi")\n')

    def test_should_answer_400_with_a_reason_the_page_can_branch_on(
        self,
    ) -> None:
        response = self.file('../../etc/passwd')

        self.assertEqual(response.status_code, 400)
        self.assertEqual(response.json()['code'], 'outside_repository')

    def test_should_not_serve_somebody_else_s_repository(self) -> None:
        stranger = CustomUser.objects.create_user(
            email='stranger@example.com', password='x', first_name='S',
        )
        self.client.force_authenticate(stranger)

        # 404 rather than 403: the queryset is scoped to membership,
        # so a project they cannot reach does not exist to them.
        self.assertEqual(self.entries().status_code, 404)
