"""A code chat working on Studio apps: any number, by any number of chats, each app's folder brought in beside the
repository from its latest save, and saved back only when it changed."""

from __future__ import annotations

from pathlib import Path
from unittest.mock import patch

from apps.organizations.__tests__.factories import make_user
from apps.projects.models import ProjectMembership
from apps.sandboxes.enums import SandboxState
from apps.sandboxes.models import Sandbox
from apps.sandboxes.services.sandbox_service import SandboxService
from apps.sprints.models import ProjectSession
from apps.sprints.utils.enums import ProjectSessionKind
from apps.studio_apps.__tests__._app_upload_test_case import AppUploadTestCase
from apps.studio_apps.__tests__._bundles import bundle_zip, manifest
from apps.studio_apps.builds import AppChatWork, AppFolder
from apps.studio_apps.models import AppInstallation, AppSource
from services.developer.container import ContainerError


class _Box:
    """A chat's sandbox, as far as its app's folder: the save it is marked as, its head, and the zip it packs put where
    the grant said."""

    def __init__(self, bucket, head: str = 'c1') -> None:
        self._bucket = bucket
        self.head = head
        self.marks: dict[Path, str] = {}
        self.unpacked: list[tuple[Path, str, str]] = []
        self.sent: list[str] = []
        self.refuses = False

    @property
    def marked(self) -> str:
        return next(iter(self.marks.values()), '')

    def app_save(self, folder: Path) -> str:
        return self.marks.get(folder, '')

    def unpack_app(self, folder: Path, url: str, *, save: str) -> None:
        if self.refuses:
            raise ContainerError('no room')
        self.unpacked.append((folder, url, save))
        self.marks[folder] = save

    def save_app(self, folder: Path, zip_path: str, *, author: str, email: str) -> tuple[str, int]:
        return self.head, 120

    def saved_app_as(self, folder: Path, save: str) -> None:
        self.marks[folder] = save

    def put_file(self, path: str, url: str, *, content_type: str) -> None:
        key = url.removeprefix('https://bucket.test/').removesuffix('?signed')
        self._bucket.arrive(key, size=120, content_type=content_type)
        self.sent.append(key)


class _AppChatTestCase(AppUploadTestCase):
    def setUp(self) -> None:
        super().setUp()
        self._publish(bundle_zip(manifest()))
        self.app = AppInstallation.objects.select_related('app').get(app__key='acme.roadmap').app
        self.project = self._project()
        ProjectMembership.objects.create(project=self.project, user=self.admin)
        for target in (
            'apps.uploads.services.upload_grants.Bucket',
            'apps.studio_apps.sources.app_source_history.Bucket',
        ):
            patcher = patch(target, return_value=self.bucket)
            patcher.start()
            self.addCleanup(patcher.stop)

    def _chat(self, user, *, app=None, state: str = SandboxState.READY) -> ProjectSession:
        session = ProjectSession.objects.create(
            project=self.project, user=user, kind=ProjectSessionKind.AGENT, agent_slug='tl'
        )
        if app is not None:
            session.apps.add(app)
        Sandbox.objects.create(project=self.project, session=session, state=state)
        return session

    def _add(self, session: ProjectSession, app_id):
        return self.client.post(f'/api/project-sessions/{session.pk}/apps/', {'app': str(app_id)}, format='json')

    def _work(self, session: ProjectSession) -> AppChatWork:
        return AppChatWork.of(session, author='Ada', email='ada@example.com')

    def _folder(self, session: ProjectSession) -> AppFolder:
        return AppFolder(session, self.app, author='Ada', email='ada@example.com')


class AppPointingTests(_AppChatTestCase):
    def test_should_set_a_code_chat_to_work_on_apps_and_no_longer(self) -> None:
        other = self._publish_other()
        session = self._chat(self.admin)

        self._add(session, self.app.pk)
        both = self._add(session, other.pk)
        one = self.client.delete(f'/api/project-sessions/{session.pk}/apps/{other.pk}/')

        self.assertEqual(both.status_code, 200, both.content)
        self.assertEqual(
            (both.data['kind'], sorted(each['name'] for each in both.data['apps'])),
            ('agent', sorted([self.app.name, other.name])),
        )
        self.assertEqual([each['id'] for each in one.data['apps']], [str(self.app.pk)])

    def test_should_let_two_chats_work_on_one_app(self) -> None:
        self._chat(self.admin, app=self.app)

        self.assertEqual(self._add(self._chat(self.admin), self.app.pk).status_code, 200)

    def test_should_refuse_someone_who_may_not_change_the_app(self) -> None:
        member = make_user('member2@example.com')
        ProjectMembership.objects.create(project=self.project, user=member)
        self.client.force_authenticate(member)

        self.assertIn('Only owners and admins', str(self._add(self._chat(member), self.app.pk).data['app']))

    def test_should_leave_a_chat_on_no_app_alone(self) -> None:
        self.assertIsNone(AppChatWork.of(self._chat(self.admin), author='Ada', email='ada@example.com'))

    def _publish_other(self):
        self._publish(bundle_zip(manifest(id='acme.notes', name='Notes')))
        return AppInstallation.objects.select_related('app').get(app__key='acme.notes').app


class AppChatWorkTests(_AppChatTestCase):
    def test_should_bring_in_an_empty_folder_before_the_first_save_and_tell_the_agent_where(self) -> None:
        box = _Box(self.bucket)
        work = self._work(self._chat(self.admin, app=self.app))

        told = work.ready(box, say=lambda line: None)

        self.assertEqual(box.unpacked, [(Path('/workspace/.worktrees/apps/acme.roadmap'), '', 'none')])
        self.assertIn('`/workspace/.worktrees/apps/acme.roadmap`', told)
        self.assertEqual(work.dirs, (Path('/workspace/.worktrees/apps/acme.roadmap'),))

    def test_should_bring_in_and_save_each_app_the_chat_works_on(self) -> None:
        box = _Box(self.bucket)
        session = self._chat(self.admin, app=self.app)
        session.apps.add(AppPointingTests._publish_other(self))
        work = self._work(session)

        work.ready(box, say=lambda line: None)

        self.assertEqual({folder.name for folder, _, _ in box.unpacked}, {'acme.roadmap', 'acme.notes'})
        self.assertEqual(len(work.dirs), 2)

    def test_should_keep_a_folder_that_is_the_latest_save_and_remake_one_that_is_not(self) -> None:
        box = _Box(self.bucket)
        session = self._chat(self.admin, app=self.app)
        saved = self._folder(session)
        saved.ready(box, say=lambda line: None)
        first = saved.save(box)

        self._work(session).ready(box, say=lambda line: None)
        kept = len(box.unpacked)
        # A newer save than the folder is, as a restore makes while the chat's sandbox is down.
        AppSource.objects.create(app=self.app, key=first.key, size=1, saved_by=self.admin, restored_from=first)
        self._work(session).ready(box, say=lambda line: None)

        self.assertEqual((kept, len(box.unpacked)), (1, 2))
        self.assertEqual(box.unpacked[-1][1], f'https://bucket.test/{first.key}?read')

    def test_should_save_the_folder_once_and_not_again_until_it_changes(self) -> None:
        box = _Box(self.bucket)
        work = self._folder(self._chat(self.admin, app=self.app))
        work.ready(box, say=lambda line: None)

        first = work.save(box)
        again = work.save(box)
        box.head = 'c2'
        changed = work.save(box)

        self.assertEqual((first.commit, again, changed.commit), ('c1', None, 'c2'))
        self.assertEqual((len(box.sent), box.marked), (2, str(changed.pk)))

    def test_should_save_nothing_and_give_the_agent_no_folder_when_it_could_not_be_brought_in(self) -> None:
        box = _Box(self.bucket)
        box.refuses = True
        said: list[str] = []
        work = self._work(self._chat(self.admin, app=self.app))

        told = work.ready(box, say=said.append)

        self.assertEqual((told, work.dirs, work.save(box)), ('', (), None))
        self.assertIn("couldn't be brought in", said[-1])

    def test_should_save_the_app_before_the_sandbox_sleeps(self) -> None:
        session = self._chat(self.admin, app=self.app)
        record = session.sandboxes.get()
        record.endpoint = 'http://box:1'
        record.save(update_fields=['endpoint'])

        with (
            patch.object(SandboxService, 'attach') as attach,
            patch('apps.studio_apps.builds.app_chat_work.AppChatWork.save') as save,
        ):
            SandboxService().suspend(record)

        save.assert_called_once_with(attach.return_value)

    def test_should_save_nothing_of_an_app_never_brought_into_the_sandbox(self) -> None:
        box = _Box(self.bucket)

        AppChatWork.of_owner(self._chat(self.admin, app=self.app)).save(box)

        self.assertEqual(box.sent, [])
