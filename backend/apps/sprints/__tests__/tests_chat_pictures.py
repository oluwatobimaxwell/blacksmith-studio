"""A picture sent in a chat reaches the model by a link that never expires, served from the bucket each time, and
no bigger than the provider looks at."""

from __future__ import annotations

import io
from unittest import mock

from django.test import override_settings
from rest_framework.test import APITestCase

from apps.sprints.models import TaskMessage, TaskMessageAttachment
from apps.sprints.services.__tests__._factories import seed_teammate_task
from apps.sprints.services.chats.chat_picture_links import ChatPictureLinks
from utils.__tests__.picture_factory import PictureFactory


@override_settings(CHAT_PICTURE_URL='https://api.example.com')
class ChatPictureTests(APITestCase):
    def setUp(self) -> None:
        self.user, _, self.task = seed_teammate_task()
        self.message = TaskMessage.objects.create(task=self.task, author=self.user, body='Match this')

    def attach(self, name: str = 'shot.png', content_type: str = 'image/png') -> TaskMessageAttachment:
        return TaskMessageAttachment.objects.create(
            message=self.message, file=f'uploads/{name}', original_name=name, content_type=content_type,
        )

    def test_should_link_a_picture_from_the_public_address_and_nothing_else(self) -> None:
        link = ChatPictureLinks.link(self.attach())

        self.assertTrue(link.startswith('https://api.example.com/chat-pictures/'))
        self.assertEqual(ChatPictureLinks.link(self.attach('spec.pdf', 'application/pdf')), '')

    def test_should_make_no_link_the_provider_could_not_fetch(self) -> None:
        attachment = self.attach()

        for local in ('http://localhost:8011', 'http://127.0.0.1:8000', 'http://backend:8000', 'http://host.docker.internal'):
            with self.subTest(local=local), override_settings(CHAT_PICTURE_URL=local):
                self.assertEqual(ChatPictureLinks.link(attachment), '')

    def fetch(self, content: bytes):
        link = ChatPictureLinks.link(self.attach())
        storage = TaskMessageAttachment._meta.get_field('file').storage
        with mock.patch.object(storage, 'open', return_value=io.BytesIO(content)) as opened:
            answer = self.client.get(link.removeprefix('https://api.example.com'))
        self.assertEqual(opened.call_args.args[0], 'uploads/shot.png')
        return answer

    def test_should_serve_the_picture_itself_to_be_kept(self) -> None:
        picture = PictureFactory.png(40, 30)

        answer = self.fetch(picture)

        self.assertEqual((answer.status_code, answer['Content-Type']), (200, 'image/png'))
        self.assertEqual(answer.content, picture)
        self.assertIn('immutable', answer['Cache-Control'])

    def test_should_shrink_a_picture_bigger_than_the_provider_looks_at(self) -> None:
        answer = self.fetch(PictureFactory.png(2589, 1251))

        self.assertEqual((answer.status_code, answer['Content-Type']), (200, 'image/png'))
        self.assertEqual(PictureFactory.size_of(answer.content), (1568, 758))

    def test_should_refuse_a_link_that_was_not_signed_here(self) -> None:
        attachment = self.attach()

        self.assertEqual(self.client.get(f'/chat-pictures/{attachment.pk}:forged').status_code, 404)
        self.assertEqual(self.client.get(f'/chat-pictures/{attachment.pk}').status_code, 404)
