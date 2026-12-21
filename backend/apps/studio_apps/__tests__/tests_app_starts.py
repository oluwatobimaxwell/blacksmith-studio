"""Starting a new app in Studio: made in a project with a code chat building it, listed as being built until it is
published, opened in a new chat later, and made by the agent from a chat; a folder is never saved under another app's
id."""

from __future__ import annotations

from unittest.mock import patch

from apps.organizations.__tests__.factories import make_manager, make_user
from apps.organizations.enums import ManagerRole
from apps.projects.models import ProjectMembership
from apps.sprints.models import ProjectSession
from apps.studio_apps.__tests__.tests_app_builds import _AppChatTestCase, _Box
from apps.studio_apps.builds.app_folder import AppFolder
from apps.studio_apps.builds.chat_codebases import ChatCodebases
from apps.studio_apps.models import App, AppSource
from services.developer.container import AgentSandbox
from studio.agent.tools.base import StudioContext, Surface
from studio.agent.tools.code.offer_publish import OfferPublishTool
from studio.agent.tools.code.open_app import OpenAppTool
from studio.agent.tools.code.start_app import StartAppTool
from studio.agent.tools.code.suggest_app_id import SuggestAppIdTool

SEND = 'apps.sprints.services.chats.project_session_service.ProjectSessionService.send'


class AppStartTests(_AppChatTestCase):
    def test_should_make_the_app_in_the_project_and_open_a_code_chat_building_it(self) -> None:
        with patch(SEND) as send:
            response = self._start(key='acme.savings', brief='A savings calculator')

        self.assertEqual(response.status_code, 201, response.content)
        app = App.objects.get(key='acme.savings')
        session = ProjectSession.objects.get(pk=response.json()['id'])
        self.assertEqual((app.name, app.publisher, app.made_in), ('Savings', self.workspace, self.project))
        self.assertEqual((session.kind, list(session.apps.all())), ('agent', [app]))
        self.assertEqual(send.call_args.kwargs['body'], 'A savings calculator')

    def test_should_refuse_an_id_another_app_has(self) -> None:
        response = self._start(key='acme.roadmap')

        self.assertEqual(response.status_code, 400)
        self.assertIn('already has that id', response.json()['detail'])

    def test_should_make_neither_the_app_nor_its_chat_when_the_brief_is_refused(self) -> None:
        self.project.repo_full_name = ''
        self.project.save(update_fields=['repo_full_name'])
        chats = ProjectSession.objects.count()

        response = self._start(key='acme.savings', brief='A savings planner')

        self.assertEqual(response.status_code, 400)
        self.assertIn('no repository', response.json()['detail'])
        self.assertFalse(App.objects.filter(key='acme.savings').exists())
        self.assertEqual(ProjectSession.objects.count(), chats)

    def test_should_say_an_id_is_taken_when_another_claims_it_at_the_same_time(self) -> None:
        App.objects.create(key='acme.savings', name='Savings', publisher=self.workspace)

        with patch('apps.studio_apps.builds.app_starter.AppIdSuggester.taken', side_effect=[set(), {'acme.savings'}]):
            with patch(SEND):
                response = self._start(key='acme.savings')

        self.assertEqual(response.status_code, 400)
        self.assertIn('already has that id', response.json()['detail'])

    def test_should_refuse_someone_who_does_not_manage_the_workspaces_apps(self) -> None:
        member = make_user('reader@example.com')
        make_manager(self.workspace, user=member, role=ManagerRole.INSTRUCTOR)
        ProjectMembership.objects.create(project=self.project, user=member)
        self.client.force_authenticate(member)

        response = self._start(key='acme.savings')

        self.assertEqual(response.status_code, 400)
        self.assertIn('Only owners and admins', response.json()['detail'])
        self.assertFalse(App.objects.filter(key='acme.savings').exists())

    def test_should_list_an_app_as_being_built_until_it_has_a_version(self) -> None:
        self._start(key='acme.savings')

        listed = self.client.get(f'/api/organizations/{self.workspace.pk}/apps/builds/').json()

        self.assertEqual(
            [(row['key'], row['made_in']['name'], row['has_code']) for row in listed],
            [
                ('acme.savings', self.project.name, False),
            ],
        )

    def test_should_open_a_new_code_chat_on_an_app(self) -> None:
        response = self.client.post(
            f'/api/organizations/{self.workspace.pk}/apps/builds/{self.app.pk}/chats/',
            {'project': str(self.project.pk)},
            format='json',
        )

        self.assertEqual(response.status_code, 201, response.content)
        self.assertEqual(list(ProjectSession.objects.get(pk=response.json()['id']).apps.all()), [self.app])

    def test_should_offer_an_app_made_in_the_project_in_the_chats_codebases(self) -> None:
        self._start(key='acme.savings')
        session = self._chat(self.admin)

        self.assertIn('Savings', [row['name'] for row in ChatCodebases.of(session, self.admin)])

    def test_should_let_the_agent_make_an_app_and_add_it_to_its_chat(self) -> None:
        session = self._chat(self.admin)
        context = StudioContext(user=self.admin, project=self.project, surface=Surface.CODE, session=session)

        result = StartAppTool().call(context, {'name': 'Savings', 'id': 'acme.savings'})

        self.assertTrue(result.is_ok, result)
        self.assertEqual([app.key for app in session.apps.all()], ['acme.savings'])

    def test_should_tell_the_chats_open_pages_when_the_agent_adds_an_app(self) -> None:
        session = self._chat(self.admin)
        context = StudioContext(user=self.admin, project=self.project, surface=Surface.CODE, session=session)

        with patch('apps.realtime_v2.RealtimeBus.task_live.publish') as publish:
            with self.captureOnCommitCallbacks(execute=True):
                StartAppTool().call(context, {'name': 'Savings', 'id': 'acme.savings'})

        self.assertEqual([call.args[1] for call in publish.call_args_list], ['apps_changed'])

    def test_should_open_an_app_on_for_the_project_in_a_tab_beside_the_chat(self) -> None:
        session = self._chat(self.admin)
        context = StudioContext(user=self.admin, project=self.project, surface=Surface.CODE, session=session)

        with patch('apps.realtime_v2.RealtimeBus.task_live.publish') as publish:
            with self.captureOnCommitCallbacks(execute=True):
                opened = OpenAppTool().call(context, {'id': self.app.key})
                missing = OpenAppTool().call(context, {'id': 'acme.nowhere'})

        self.assertTrue(opened.is_ok, opened)
        self.assertEqual(missing.reason, 'no_tab')
        self.assertIn(f'({self.app.key})', missing.message)
        self.assertEqual(
            [(call.args[1], call.kwargs['app']) for call in publish.call_args_list], [('open_app', self.app.key)]
        )

    def test_should_open_an_app_on_the_page_asked_for(self) -> None:
        session = self._chat(self.admin)
        context = StudioContext(user=self.admin, project=self.project, surface=Surface.CODE, session=session)

        with patch('apps.realtime_v2.RealtimeBus.task_live.publish') as publish:
            with self.captureOnCommitCallbacks(execute=True):
                opened = OpenAppTool().call(context, {'id': self.app.key, 'route': '/tickets/t1?tab=notes'})
                refused = OpenAppTool().call(context, {'id': self.app.key, 'route': 'tickets'})

        self.assertIn('on /tickets/t1?tab=notes', opened.data['message'])
        self.assertEqual(refused.reason, 'bad_route')
        self.assertEqual([call.kwargs['route'] for call in publish.call_args_list], ['/tickets/t1?tab=notes'])

    def test_should_offer_publish_on_the_apps_card_saying_who_can_press_it(self) -> None:
        AppSource.objects.create(app=self.app, key='app_source/roadmap.zip', size=10)
        member = make_user('dev@example.com')
        ProjectMembership.objects.create(project=self.project, user=member)

        def offer(user, key=self.app.key):
            context = StudioContext(user=user, project=self.project, surface=Surface.CODE, session=self._chat(user))
            return OfferPublishTool().call(context, {'id': key})

        with patch('apps.studio_apps.publishing.app_publish_version.AppPublishVersion._saved', return_value=''):
            by_admin, by_member, missing = offer(self.admin), offer(member), offer(self.admin, 'acme.nowhere')

        self.assertIn('Tell them to press Publish', by_admin.data['message'])
        self.assertIn('Only owners and admins can press it', by_member.data['message'])
        self.assertEqual(missing.reason, 'no_app')

    def test_should_open_the_dev_install_this_chat_runs_over_the_uploaded_app(self) -> None:
        session = self._chat(self.admin)
        dev = self._dev_install(running_in=session)

        self.assertEqual(self._opened_in(session), dev)

    def test_should_open_the_uploaded_app_when_another_chat_of_the_owner_runs_its_dev_install(self) -> None:
        session = self._chat(self.admin)
        self._dev_install(running_in=self._chat(self.admin))

        self.assertEqual(self._opened_in(session), self.app.key)

    def _dev_install(self, *, running_in: ProjectSession) -> str:
        """The owner's dev install of acme.roadmap, on for the project beside the uploaded app, run by `running_in`."""
        dev = App.dev_key(self.app.key, self.workspace.pk, self.admin.pk)
        App.objects.filter(pk=self._publish_other().pk).update(key=dev, dev_chat=running_in)
        return dev

    def _opened_in(self, session: ProjectSession) -> str:
        context = StudioContext(user=self.admin, project=self.project, surface=Surface.CODE, session=session)
        publishing = patch('apps.realtime_v2.RealtimeBus.task_live.publish')
        with publishing as publish, self.captureOnCommitCallbacks(execute=True):
            opened = OpenAppTool().call(context, {'id': self.app.key})
        self.assertTrue(opened.is_ok, opened)
        return publish.call_args.kwargs['app']

    def test_should_suggest_ids_from_the_workspaces_handle_and_say_which_are_taken(self) -> None:
        App.objects.create(key=f'{self.workspace.slug}.savings', name='Savings', publisher=self.workspace)
        context = StudioContext(
            user=self.admin, project=self.project, surface=Surface.CODE, session=self._chat(self.admin)
        )

        result = SuggestAppIdTool().call(context, {'names': ['Savings', 'Café Planner!']})

        self.assertTrue(result.is_ok, result)
        handle = self.workspace.slug
        self.assertEqual(
            result.data['ids'],
            [
                {'name': 'Savings', 'id': f'{handle}.savings', 'taken': True},
                {'name': 'Café Planner!', 'id': f'{handle}.cafe-planner', 'taken': False},
            ],
        )

    def test_should_tell_the_agent_how_to_make_a_new_app_with_its_id(self) -> None:
        with patch(SEND):
            self._start(key='acme.savings')
        app = App.objects.get(key='acme.savings')
        session = self._chat(self.admin, app=app)

        told = AppFolder(session, app, author='Ada', email='ada@example.com').ready(_Box(self.bucket), say=print)

        self.assertIn('--id acme.savings --name "Savings"', told)

    def test_should_not_save_a_folder_whose_manifest_gives_another_apps_id(self) -> None:
        box = _Box(self.bucket)
        work = self._work(self._chat(self.admin, app=self.app))
        work.ready(box, say=lambda line: None)
        box.head = 'c1'
        box.manifest_ids[AgentSandbox.app_folder(self.app.key)] = 'acme.savings'
        said: list[str] = []

        self.assertFalse(work.save(box, say=said.append))

        self.assertEqual(self.app.sources.count(), 0)
        self.assertIn('Put its id back', said[0])

    def _start(self, *, key: str, brief: str = ''):
        return self.client.post(
            f'/api/organizations/{self.workspace.pk}/apps/builds/',
            {'name': 'Savings', 'key': key, 'project': str(self.project.pk), 'brief': brief},
            format='json',
        )
