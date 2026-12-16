"""A design note picked from an element on the page: the element kept with it, and named for the teammate."""

from __future__ import annotations

from unittest import mock

from rest_framework.test import APITestCase

from apps.sprints.models import DesignNote, TaskDomain
from apps.sprints.services.__tests__._factories import seed_teammate_task
from apps.sprints.services.checks.design_note_service import DesignNoteService

ELEMENT = {'selector': 'main > form button.primary', 'text': 'Sign in', 'width': 120, 'height': 40, 'component': 'SignInForm'}


class DesignNoteElementTests(APITestCase):
    def setUp(self) -> None:
        self.user, self.project, self.task = seed_teammate_task()
        type(self.project).objects.filter(pk=self.project.pk).update(design_review_enabled=True)
        type(self.task).objects.filter(pk=self.task.pk).update(domain=TaskDomain.FRONTEND)
        self.task.refresh_from_db()
        self.client.force_authenticate(user=self.user)

    def write(self, body: dict):
        with mock.patch('apps.realtime_v2.RealtimeBus'):
            return self.client.post(f'/api/tasks/{self.task.pk}/design-review/notes/', body, format='json')

    def test_should_keep_the_element_a_note_was_picked_from(self) -> None:
        response = self.write({'text': 'Too small.', 'page_url': 'https://s1.example.com/login', 'element': ELEMENT})

        self.assertEqual(response.status_code, 200, response.content)
        self.assertEqual(DesignNote.objects.get().element, ELEMENT)

    def test_should_keep_no_element_for_a_note_that_was_not_picked(self) -> None:
        response = self.write({'text': 'Too tight.'})

        self.assertEqual(response.status_code, 200, response.content)
        self.assertEqual(DesignNote.objects.get().element, {})

    def test_should_refuse_an_element_with_no_selector(self) -> None:
        response = self.write({'text': 'Too small.', 'element': {**ELEMENT, 'selector': ''}})

        self.assertEqual(response.status_code, 400)

    def test_should_name_the_element_for_the_teammate(self) -> None:
        note = DesignNote(task=self.task, text='Too small.', element=ELEMENT)

        self.assertIn('element `main > form button.primary` in <SignInForm> reading "Sign in" 120×40 px', DesignNoteService.as_words(note))
