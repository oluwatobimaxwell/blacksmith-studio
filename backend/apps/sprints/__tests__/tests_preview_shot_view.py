"""A screenshot an agent took in a chat, read back for the chat to open: its own and its tickets', no one else's."""

from __future__ import annotations

from datetime import timedelta

from django.test import TestCase
from django.utils import timezone
from rest_framework.test import APIClient

from apps.ai.agent_slugs import AgentSlug
from apps.previews.__tests__._factories import seed_starter_project
from apps.sprints.models import ProjectSession, SessionTicket
from apps.sprints.utils.enums import ProjectSessionKind
from apps.sprints.__tests__.factories import make_sprint, make_task
from apps.uploads.enums import UploadPurpose
from apps.uploads.models import Upload


class PreviewShotViewTests(TestCase):
    def setUp(self) -> None:
        self.project = seed_starter_project()
        self.user = self.project.user
        self.session = ProjectSession.objects.create(
            project=self.project, user=self.user, kind=ProjectSessionKind.AGENT, agent_slug=AgentSlug.RAVI,
        )
        self.sprint = make_sprint(self.project)
        self.task = make_task(self.sprint)
        SessionTicket.objects.create(session=self.session, task=self.task, added_by=self.user)
        self.client = APIClient()
        self.client.force_authenticate(self.user)

    def shot(self, owner_id: str, purpose: str = UploadPurpose.PREVIEW_SHOT) -> Upload:
        return Upload.objects.create(
            user=self.user, purpose=purpose, owner_id=owner_id, key=f'uploads/{owner_id}/{purpose}.png',
            name='preview.png', content_type='image/png', size=12, expires_at=timezone.now() + timedelta(days=1),
        )

    def read(self, shot_id) -> object:
        return self.client.get(f'/api/project-sessions/{self.session.pk}/preview-shots/{shot_id}/')

    def test_should_answer_with_a_shot_taken_for_one_of_the_chats_tickets(self) -> None:
        shot = self.shot(str(self.task.pk))

        response = self.read(shot.pk)

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data['original_name'], 'preview.png')
        self.assertEqual(response.data['content_type'], 'image/png')
        self.assertIn('preview_shot.png', response.data['url'])

    def test_should_answer_with_a_shot_taken_for_the_chat_itself(self) -> None:
        self.assertEqual(self.read(self.shot(str(self.session.pk)).pk).status_code, 200)

    def test_should_not_answer_with_a_shot_of_another_ticket(self) -> None:
        elsewhere = make_task(self.sprint)

        self.assertEqual(self.read(self.shot(str(elsewhere.pk)).pk).status_code, 404)

    def test_should_not_answer_with_another_kind_of_upload(self) -> None:
        self.assertEqual(self.read(self.shot(str(self.task.pk), UploadPurpose.QA_EVIDENCE).pk).status_code, 404)

    def test_should_say_a_swept_or_unknown_shot_is_gone(self) -> None:
        self.assertEqual(self.read('not-an-id').status_code, 404)
