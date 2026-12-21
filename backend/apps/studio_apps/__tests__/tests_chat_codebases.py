"""The codebases a code chat's Code tab can show: the repository, the apps the chat works on, and the workspace's other
apps switched on for the project that the person may change, which picking adds."""

from __future__ import annotations

from apps.organizations.__tests__.factories import make_manager, make_user
from apps.organizations.enums import ManagerRole
from apps.studio_apps.__tests__.tests_app_builds import _AppChatTestCase
from apps.studio_apps.builds.chat_codebases import ChatCodebases
from apps.studio_apps.models import AppInstallation, ProjectSelection


class ChatCodebasesTests(_AppChatTestCase):
    def test_should_list_the_repository_the_chats_apps_and_those_it_could_work_on(self) -> None:
        other = self._publish_other()
        session = self._chat(self.admin, app=self.app)

        listed = self._codebases(session)

        self.assertEqual(
            [(row['kind'], row['name'], row['on_chat']) for row in listed],
            [('repository', 'Repository', True), ('app', 'Roadmap', True), ('app', 'Notes', False)],
        )
        self.assertEqual((listed[0]['id'], listed[2]['id']), (None, str(other.pk)))

    def test_should_leave_out_an_app_not_switched_on_for_the_project(self) -> None:
        self._publish_other()
        AppInstallation.objects.filter(app__key='acme.notes').update(project_selection=ProjectSelection.SELECTED)
        session = self._chat(self.admin)

        self.assertEqual([row['name'] for row in self._codebases(session)], ['Repository', 'Roadmap'])

    def test_should_offer_no_apps_to_add_to_someone_who_may_not_change_them(self) -> None:
        member = make_user('reader@example.com')
        make_manager(self.workspace, user=member, role=ManagerRole.INSTRUCTOR)
        session = self._chat(member)

        self.assertEqual([row['name'] for row in ChatCodebases.of(session, member)], ['Repository'])

    def test_should_list_a_new_chats_codebases_before_it_is_made(self) -> None:
        self._publish_other()

        asked = {'project': str(self.project.pk), 'kind': 'agent'}
        response = self.client.get('/api/project-sessions/new-codebases/', asked)

        self.assertEqual(response.status_code, 200, response.content)
        self.assertEqual(
            [(row['name'], row['on_chat']) for row in response.json()],
            [('Repository', True), ('Notes', False), ('Roadmap', False)],
        )

    def _codebases(self, session) -> list[dict]:
        response = self.client.get(f'/api/project-sessions/{session.pk}/codebases/')
        self.assertEqual(response.status_code, 200, response.content)
        return response.json()
