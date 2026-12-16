"""The pages a chat message can be sent from, and what the teammate is told of each."""

from __future__ import annotations

from django.test import TestCase
from rest_framework import serializers

from apps.projects.models import ProjectDocument

from apps.sprints.models import SprintStatus, Task, TaskStatus
from apps.sprints.services.__tests__._factories import seed_project, seed_sprint, seed_user
from apps.sprints.services.page_views import PageViews


class PageViewsTests(TestCase):
    def setUp(self) -> None:
        self.project = seed_project(seed_user())
        self.sprint = seed_sprint(self.project, status=SprintStatus.ACTIVE, name='Payments')
        self.task = Task.objects.create(sprint=self.sprint, title='Refund a payment', code='S1-004', status=TaskStatus.IN_PROGRESS)

    def _spoken(self, view: dict) -> str:
        return PageViews.spoken(self.project, PageViews.validate(view), 'What next?')

    def test_should_tell_the_teammate_the_sprint_page_it_was_sent_from(self) -> None:
        said = self._spoken({'kind': 'sprint', 'sprint': str(self.sprint.pk)})

        self.assertIn('"Payments", which is active', said)
        self.assertTrue(said.endswith('What next?'))

    def test_should_name_the_ticket_and_where_it_stands(self) -> None:
        self.assertIn('ticket S1-004 Refund a payment, which is in progress', self._spoken({'kind': 'task', 'task': str(self.task.pk)}))

    def test_should_say_the_backlog_and_the_codebase_with_nothing_more(self) -> None:
        self.assertIn('the backlog', self._spoken({'kind': 'backlog'}))
        self.assertIn('the codebase', self._spoken({'kind': 'codebase'}))

    def test_should_name_the_doc_open_in_docs(self) -> None:
        doc = ProjectDocument.objects.create(project=self.project, kind='other', title='How deploys work', body='')

        self.assertIn('reading "How deploys work"', self._spoken({'kind': 'docs', 'doc': str(doc.pk)}))
        self.assertIn('reading docs/setup.md in the repository', self._spoken({'kind': 'docs', 'path': 'docs/setup.md'}))

    def test_should_keep_a_command_the_message_starts_with_first(self) -> None:
        said = PageViews.spoken(self.project, PageViews.validate({'kind': 'codebase'}), '/plan the login page')

        self.assertTrue(said.startswith('/plan (Sent from the codebase'))
        self.assertTrue(said.endswith('\n\nthe login page'))

    def test_should_say_the_security_center(self) -> None:
        self.assertIn('Sent from the Security center.', self._spoken({'kind': 'security'}))

    def test_should_say_nothing_of_another_project_s_sprint(self) -> None:
        other = seed_sprint(seed_project(seed_user('other@example.com'), name='Other'), status=SprintStatus.ACTIVE)

        self.assertEqual(self._spoken({'kind': 'sprint', 'sprint': str(other.pk)}), 'What next?')

    def test_should_refuse_a_kind_it_does_not_know(self) -> None:
        with self.assertRaises(serializers.ValidationError):
            PageViews.validate({'kind': 'calendar'})
