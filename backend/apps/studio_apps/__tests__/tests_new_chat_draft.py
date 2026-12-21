"""A new chat made on its first message with what its draft held: its id, the branch its work starts from, and the
apps it works on, all or nothing."""

from __future__ import annotations

import uuid

from apps.organizations.__tests__.factories import make_manager, make_user
from apps.organizations.enums import ManagerRole
from apps.projects.models import ProjectMembership
from apps.sprints.models import ProjectSession
from apps.studio_apps.__tests__.tests_app_builds import _AppChatTestCase


class NewChatDraftTests(_AppChatTestCase):
    def test_should_make_the_chat_with_its_drafts_base_branch_and_apps(self) -> None:
        draft = str(uuid.uuid4())

        made = self._start({'id': draft, 'base_branch': 'develop', 'apps': [str(self.app.pk)]})

        self.assertEqual(made.status_code, 201, made.content)
        chat = made.json()
        self.assertEqual((chat['base_branch'], [app['name'] for app in chat['apps']]), ('develop', ['Roadmap']))

    def test_should_make_no_chat_when_an_app_in_the_draft_is_refused(self) -> None:
        member = make_user('reader@example.com')
        make_manager(self.workspace, user=member, role=ManagerRole.INSTRUCTOR)
        ProjectMembership.objects.create(project=self.project, user=member)
        self.client.force_authenticate(member)
        draft = str(uuid.uuid4())

        refused = self._start({'id': draft, 'apps': [str(self.app.pk)]})

        self.assertEqual(refused.status_code, 400, refused.content)
        self.assertFalse(ProjectSession.objects.filter(pk=draft).exists())

    def _start(self, draft: dict):
        body = {'project': str(self.project.pk), 'kind': 'agent', **draft}
        return self.client.post('/api/project-sessions/', body, format='json')
