"""Every doc a project has, in one read."""

from __future__ import annotations

from rest_framework.test import APIClient

from apps.projects.models import DocumentKind, ProjectDocument
from apps.projects.__tests__.tests_codebase_file import CodebaseFileTestCase

URL = '/api/projects/documents/library/'


class DocLibraryTests(CodebaseFileTestCase):
    def library(self) -> dict:
        client = APIClient()
        client.force_authenticate(self.user)
        response = client.get(URL, {'project_id': str(self.project.id)})
        self.assertEqual(response.status_code, 200, response.content)
        return response.json()

    def test_should_give_the_projects_docs_and_not_the_repositorys(self) -> None:
        ProjectDocument.objects.create(project=self.project, kind=DocumentKind.REFERENCE, title='How billing works', created_by_user=self.user)
        self.write('README.md', '# The shop\n')

        library = self.library()

        self.assertEqual([doc['title'] for doc in library['documents']], ['How billing works'])
        self.assertNotIn('codebase', library)

    def test_should_not_find_a_project_by_an_id_that_is_not_one(self) -> None:
        client = APIClient()
        client.force_authenticate(self.user)

        self.assertEqual(client.get(URL, {'project_id': 'abc'}).status_code, 404)
