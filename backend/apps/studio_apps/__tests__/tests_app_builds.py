"""A code chat working on Studio apps: any number, by any number of chats, each app's folder brought in beside the
repository from its latest save, and saved back only when it changed."""

from __future__ import annotations

from pathlib import Path
from types import SimpleNamespace
from unittest.mock import patch

from django.test import override_settings
from django.utils import timezone

from apps.organizations.__tests__.factories import make_user
from apps.projects.models import ProjectMembership
from apps.sandboxes.enums import OperationKind, SandboxState
from apps.sandboxes.models import Sandbox, SandboxOperation
from apps.sandboxes.services.sandbox_service import SandboxService
from apps.sprints.models import ProjectSession
from apps.sprints.utils.enums import ProjectSessionKind
from apps.studio_apps.__tests__._app_upload_test_case import AppUploadTestCase
from apps.studio_apps.__tests__._bundles import bundle_zip, manifest
from apps.studio_apps.builds import AppChatWork, AppFolder
from apps.studio_apps.builds.app_chat_inbox import AppChatInbox
from apps.studio_apps.exceptions import AppSourceMoved
from apps.studio_apps.models import AppInstallation, AppSource
from apps.studio_apps.sources import AppSourceHistory
from services.developer.claude_code.inbox_message import InboxMessage
from services.developer.container import ContainerError
from services.developer.container.file_save import FileSave


class _Inbox:
    """A running chat's inbox, as far as the messages waiting in it."""

    def __init__(self, messages) -> None:
        self._messages = messages

    def waiting(self):
        return list(self._messages)


class _Box:
    """A chat's sandbox, as far as its apps' folders: each one's mark (the save it holds and the commit that save is),
    one head for what the chat committed, the merges asked of it, and the zips it packs put where the grant said."""

    def __init__(self, bucket) -> None:
        self._bucket = bucket
        self.head = 'base'
        self.marks: dict[Path, tuple[str, str]] = {}
        self.unpacked: list[tuple[Path, str, str]] = []
        self.merged: list[str] = []
        self.removed: list[Path] = []
        self.sent: list[str] = []
        self.written: list[tuple[str, str, bytes]] = []
        self.refuses = self.clashes = self.unsettled = False
        #: Folders whose saves fail, as a pack the bucket never got.
        self.failing: set[Path] = set()
        #: What a write answers, and what runs while it writes.
        self.answer = FileSave('saved')
        self.while_writing = lambda: None
        self.packed: list[str] = []
        self.dev_key: str | None = None
        self.devs: list[tuple[Path, str, str, str]] = []
        self.stopped_devs: list[Path] = []
        self.dropped: list[str] = []
        #: The id each folder's manifest.json gives, where it has one.
        self.manifest_ids: dict[Path, str] = {}

    @property
    def marked(self) -> str:
        return next(iter(self.marks.values()), ('', ''))[0]

    def app_manifest_id(self, folder: Path) -> str | None:
        return self.manifest_ids.get(folder)

    def app_mark(self, folder: Path) -> tuple[str, str, bool]:
        save, since = self.marks.get(folder, ('', ''))
        return save, since, self.unsettled

    def unpack_app(self, folder: Path, url: str, *, save: str) -> None:
        if self.refuses:
            raise ContainerError('no room')
        self.unpacked.append((folder, url, save))
        self.head = 'base'
        self.marks[folder] = (save, 'base')

    def merge_save(self, folder: Path, url: str, *, save: str, since: str, author: str, email: str) -> bool:
        self.merged.append(save)
        self.marks[folder] = (save, f'of{len(self.merged)}')
        if self.head == since:
            self.head = f'of{len(self.merged)}'
        else:
            self.head = f'merge{len(self.merged)}'
            self.unsettled = self.clashes
        return not self.clashes

    def save_app(self, folder: Path, zip_path: str, *, author: str, email: str, since: str):
        self.packed.append(zip_path)
        if self.unsettled or folder in self.failing:
            return None
        return self.head, None if self.head == since else 120

    def saved_app_as(self, folder: Path, save: str) -> None:
        self.marks[folder] = (save, self.head)

    def drop_file(self, path: str) -> None:
        self.dropped.append(path)

    def has_dev_key(self) -> bool:
        return self.dev_key is not None

    def start_dev(
        self, folders: list[Path], *, studio_url: str, workspace_id: str, workspace_name: str, key: str = ''
    ) -> None:
        if key:
            self.dev_key = key
        self.devs.extend((folder, studio_url, workspace_id, key) for folder in folders)

    def stop_dev(self, folder: Path) -> None:
        self.stopped_devs.append(folder)

    def remove_app(self, folder: Path) -> None:
        self.removed.append(folder)
        self.marks.pop(folder, None)

    def save_file(self, path: str, data: bytes, *, opened_sha: str, root: str):
        self.while_writing()
        if self.answer.outcome == 'saved':
            self.written.append((root, path, data))
            self.head = f'edit{len(self.written)}'
        return self.answer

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

    def _publish_other(self):
        self._publish(bundle_zip(manifest(id='acme.notes', name='Notes')))
        return AppInstallation.objects.select_related('app').get(app__key='acme.notes').app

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

    def test_should_not_take_an_app_off_a_chat_while_its_sandbox_holds_unsaved_app_changes(self) -> None:
        session = self._chat(self.admin, app=self.app)
        session.sandboxes.update(holds_unsaved_apps=True)

        refused = self.client.delete(f'/api/project-sessions/{session.pk}/apps/{self.app.pk}/')

        self.assertEqual(refused.status_code, 400)
        self.assertIn("couldn't be saved yet", str(refused.data['app']))
        self.assertEqual(list(session.apps.all()), [self.app])

    def test_should_not_take_an_app_off_a_chat_while_a_run_holds_its_sandbox(self) -> None:
        session = self._chat(self.admin, app=self.app)
        self._lease(session)

        refused = self.client.delete(f'/api/project-sessions/{session.pk}/apps/{self.app.pk}/')

        self.assertEqual(refused.status_code, 400)
        self.assertIn('working right now', str(refused.data['app']))
        self.assertEqual(list(session.apps.all()), [self.app])

    def test_should_keep_an_app_on_its_chat_until_a_failed_final_save_is_retried_and_the_run_ends(self) -> None:
        session = self._chat(self.admin, app=self.app)
        record = session.sandboxes.get()
        lease = self._lease(session)
        SandboxService().save_apps(record, None, saved=False)
        lease.ended_at = timezone.now()
        lease.save(update_fields=['ended_at'])
        after_failure = self.client.delete(f'/api/project-sessions/{session.pk}/apps/{self.app.pk}/').status_code

        retry = self._lease(session)
        SandboxService().save_apps(record, None, saved=True)
        during_retry = self.client.delete(f'/api/project-sessions/{session.pk}/apps/{self.app.pk}/').status_code
        retry.ended_at = timezone.now()
        retry.save(update_fields=['ended_at'])
        after_retry = self.client.delete(f'/api/project-sessions/{session.pk}/apps/{self.app.pk}/').status_code

        self.assertEqual((after_failure, during_retry, after_retry), (400, 400, 200))
        self.assertEqual(list(session.apps.all()), [])

    def test_should_take_the_apps_a_run_works_on_as_it_brings_them_in(self) -> None:
        session = self._chat(self.admin, app=self.app)
        work = self._work(session)
        session.apps.clear()

        work.ready(_Box(self.bucket), say=lambda line: None)

        self.assertEqual(work.dirs, ())

    def test_should_tell_the_chat_its_apps_are_left_out_on_a_server_without_sandboxes(self) -> None:
        from apps.sprints.services.task_work.steps.turn_step import TurnStep

        said: list[str] = []
        run = SimpleNamespace(session_id=1, session=self._chat(self.admin, app=self.app))

        with override_settings(AGENT_SANDBOXES_ENABLED=False):
            runner = TurnStep._runner(run, author='Ada', on_progress=said.append)

        self.assertIsNone(runner)
        self.assertIn("can't work on the chat's apps", said[0])

    def _lease(self, session: ProjectSession) -> SandboxOperation:
        return SandboxOperation.objects.create(sandbox=session.sandboxes.get(), kind=OperationKind.IMPLEMENT)

    def test_should_let_two_chats_work_on_one_app(self) -> None:
        self._chat(self.admin, app=self.app)

        self.assertEqual(self._add(self._chat(self.admin), self.app.pk).status_code, 200)

    def test_should_refuse_someone_who_may_not_change_the_app(self) -> None:
        member = make_user('member2@example.com')
        ProjectMembership.objects.create(project=self.project, user=member)
        self.client.force_authenticate(member)

        self.assertIn('Only owners and admins', str(self._add(self._chat(member), self.app.pk).data['app']))

    def test_should_leave_a_chat_on_no_app_alone(self) -> None:
        box = _Box(self.bucket)
        work = AppChatWork.of(self._chat(self.admin), author='Ada', email='ada@example.com')

        self.assertEqual(work.ready(box, say=lambda line: None), '')
        self.assertTrue(work.save(box))
        self.assertEqual((box.unpacked, work.dirs), ([], ()))

    def test_should_try_again_to_bring_in_an_app_whose_folder_failed_to_come_in(self) -> None:
        box = _Box(self.bucket)
        work = AppChatWork.of(self._chat(self.admin, app=self.app), author='Ada', email='ada@example.com')
        box.refuses = True
        work.ready(box, say=lambda line: None)
        box.refuses = False

        work.ready_added(box, say=lambda line: None)

        self.assertEqual(work.dirs, (Path('/workspace/.worktrees/apps/acme.roadmap'),))
        self.assertEqual(len(box.unpacked), 1)

    def test_should_bring_in_an_app_added_while_the_run_goes_on_before_the_next_message(self) -> None:
        box = _Box(self.bucket)
        session = self._chat(self.admin)
        work = AppChatWork.of(session, author='Ada', email='ada@example.com')
        work.ready(box, say=lambda line: None)
        session.apps.add(self.app)
        inbox = _Inbox([InboxMessage(id='1', text='Build it')])

        [message] = AppChatInbox(inbox, work, box, say=lambda line: None).waiting()

        self.assertEqual(box.unpacked, [(Path('/workspace/.worktrees/apps/acme.roadmap'), '', 'none')])
        self.assertTrue(message.text.startswith('Build it'))
        self.assertIn('`/workspace/.worktrees/apps/acme.roadmap`', message.text)
        self.assertEqual(message.said, 'Build it')
        self.assertEqual(AppChatInbox(inbox, work, box, say=lambda line: None).waiting()[0].text, 'Build it')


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

    def test_should_keep_a_folder_that_is_the_latest_save_and_merge_a_newer_one_in(self) -> None:
        box = _Box(self.bucket)
        work = self._work(self._chat(self.admin, app=self.app))
        work.ready(box, say=lambda line: None)
        box.head = 'mine'
        work.save(box)

        work.ready(box, say=lambda line: None)
        kept = (len(box.unpacked), list(box.merged))
        newer = self._newer_save()
        work.ready(box, say=lambda line: None)

        self.assertEqual(kept, (1, []))
        self.assertEqual((len(box.unpacked), box.merged), (1, [str(newer.pk)]))

    def test_should_save_the_folder_once_and_not_again_until_it_changes(self) -> None:
        box = _Box(self.bucket)
        work = self._work(self._chat(self.admin, app=self.app))
        work.ready(box, say=lambda line: None)

        box.head = 'c1'
        work.save(box)
        work.save(box)
        box.head = 'c2'
        work.save(box)

        self.assertEqual(list(self.app.sources.values_list('commit', flat=True)), ['c2', 'c1'])
        self.assertEqual((len(box.sent), box.marked), (2, str(self.app.sources.first().pk)))

    def test_should_not_save_an_unchanged_folder_over_a_newer_save_from_another_chat(self) -> None:
        box = _Box(self.bucket)
        work = self._work(self._chat(self.admin, app=self.app))
        work.ready(box, say=lambda line: None)
        newer = self._newer_save()

        self.assertTrue(work.save(box))

        self.assertEqual((box.sent, AppSource.objects.filter(app=self.app).first()), ([], newer))

    def test_should_merge_a_save_made_meanwhile_before_saving_over_it(self) -> None:
        box = _Box(self.bucket)
        work = self._work(self._chat(self.admin, app=self.app))
        work.ready(box, say=lambda line: None)
        box.head = 'mine'
        newer = self._newer_save()

        self.assertTrue(work.save(box))

        latest = self.app.sources.first()
        self.assertEqual((box.merged, latest.commit, len(box.sent)), ([str(newer.pk)], 'merge1', 1))

    def test_should_leave_clashes_for_the_agent_and_save_nothing_until_they_are_settled(self) -> None:
        box = _Box(self.bucket)
        box.clashes = True
        said: list[str] = []
        work = self._work(self._chat(self.admin, app=self.app))
        work.ready(box, say=lambda line: None)
        box.head = 'mine'
        newer = self._newer_save()

        unsaved = work.save(box, say=said.append)
        told = work.ready(box, say=lambda line: None)
        still = work.save(box, say=said.append)

        self.assertEqual((unsaved, still, box.sent), (False, False, []))
        self.assertIn('`git add` it', told)
        self.assertEqual(self.app.sources.first(), newer)
        self.assertIn('saved in another chat meanwhile', said[0])

    def test_should_leave_an_app_out_once_its_owner_may_no_longer_change_it(self) -> None:
        box = _Box(self.bucket)
        session = self._chat(self.admin, app=self.app)
        self._work(session).ready(box, say=lambda line: None)
        said: list[str] = []

        with patch(
            'apps.studio_apps.builds.app_folder.AppSourceAccess.refusal',
            return_value="Only owners and admins can change an app's code.",
        ):
            work = self._work(session)
            told = work.ready(box, say=said.append)
            box.head = 'mine'
            saved = work.save(box)

        self.assertEqual((told, work.dirs, saved, box.sent), ('', (), True, []))
        self.assertEqual(box.removed, [Path('/workspace/.worktrees/apps/acme.roadmap')])
        self.assertIn('left out of this reply', said[-1])

    def test_should_save_nothing_and_give_the_agent_no_folder_when_it_could_not_be_brought_in(self) -> None:
        box = _Box(self.bucket)
        box.refuses = True
        said: list[str] = []
        work = self._work(self._chat(self.admin, app=self.app))

        told = work.ready(box, say=said.append)

        self.assertEqual((told, work.dirs, work.save(box), box.sent), ('', (), True, []))
        self.assertIn("couldn't be brought in", said[-1])

    def test_should_save_the_app_before_the_sandbox_sleeps(self) -> None:
        record = self._live_sandbox()

        with (
            patch.object(SandboxService, 'attach') as attach,
            patch('apps.studio_apps.builds.app_chat_work.AppChatWork.save') as save,
        ):
            SandboxService().suspend(record)

        save.assert_called_once_with(attach.return_value)

    def test_should_suspend_rather_than_discard_a_sandbox_whose_app_is_not_saved(self) -> None:
        record = self._live_sandbox()

        with (
            patch.object(SandboxService, 'attach') as attach,
            patch('apps.studio_apps.builds.app_chat_work.AppChatWork.save', return_value=False),
        ):
            SandboxService().discard(record)

        record.refresh_from_db()
        attach.return_value.discard.assert_not_called()
        self.assertEqual((record.state, record.holds_unsaved_apps), (SandboxState.SUSPENDED, True))

    def test_should_keep_a_sandbox_holding_unsaved_app_changes_from_cleanup_until_a_save_has_them(self) -> None:
        record = self._chat(self.admin, app=self.app).sandboxes.get()
        record.state, record.holds_unsaved_apps = SandboxState.ARCHIVED, True
        record.save(update_fields=['state', 'holds_unsaved_apps'])

        with patch.object(SandboxService, 'attach') as attach:
            SandboxService().discard(record)
            kept = (record.state, attach.return_value.discard.called)
            SandboxService().save_apps(record, attach.return_value, saved=True)
            SandboxService().discard(record)

        record.refresh_from_db()
        self.assertEqual(kept, (SandboxState.ARCHIVED, False))
        self.assertEqual((record.state, record.holds_unsaved_apps), (SandboxState.FINISHED, False))

    def test_should_save_nothing_of_an_app_never_brought_into_the_sandbox(self) -> None:
        box = _Box(self.bucket)

        AppChatWork.of_owner(self._chat(self.admin, app=self.app)).save(box)

        self.assertEqual(box.sent, [])

    def test_should_refuse_a_save_made_over_one_that_is_no_longer_the_newest(self) -> None:
        older = self._newer_save()
        self._newer_save()

        with self.assertRaises(AppSourceMoved):
            AppSourceHistory().save(user=self.admin, app=self.app, upload_id='unused', based_on=str(older.pk))

    def _newer_save(self) -> AppSource:
        """A save made elsewhere, as another chat's or a restore."""
        return AppSource.objects.create(
            app=self.app, key='apps/other.zip', size=1, saved_by=self.admin, commit='theirs'
        )

    def _live_sandbox(self) -> Sandbox:
        record = self._chat(self.admin, app=self.app).sandboxes.get()
        record.endpoint = 'http://box:1'
        record.save(update_fields=['endpoint'])
        return record
