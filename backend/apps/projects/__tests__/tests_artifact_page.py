"""What the agent is told about an ask made from inside an artifact."""

from __future__ import annotations

from django.test import TestCase

from apps.projects.__tests__.tests_page_artifacts import _project
from apps.projects.models import DocumentKind, ProjectDocument
from apps.projects.services.artifact_page import ArtifactPage
from apps.users.models import CustomUser


class ArtifactPageTests(TestCase):
    def setUp(self) -> None:
        user = CustomUser.objects.create_user(email='ada@example.com', password='x')
        self.project = _project(user)
        self.doc = ProjectDocument.objects.create(project=self.project, title='Support rota', kind=DocumentKind.OTHER)

    def test_should_name_the_artifact_and_keep_the_agent_on_it(self) -> None:
        note = ArtifactPage().note(self.project, {'doc': str(self.doc.pk)})

        self.assertIn(f'"Support rota" ({self.doc.pk})', note)
        self.assertIn('Reply in a comment only when this message names one', note)
        self.assertIn('never look for more in the sandbox', note)
        self.assertIn('writes into this artifact, never a new one', note)

    def test_should_say_nothing_for_an_artifact_that_is_gone(self) -> None:
        self.assertEqual(ArtifactPage().note(self.project, {'doc': '00000000-0000-0000-0000-000000000000'}), '')
