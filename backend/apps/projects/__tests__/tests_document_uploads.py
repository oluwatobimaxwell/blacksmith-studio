"""Files uploaded to a project's docs: each kept as a doc of its own, as it was uploaded."""

from __future__ import annotations

import tempfile
from datetime import timedelta
from unittest.mock import patch

from django.core.files.base import ContentFile
from django.core.files.storage import default_storage
from django.test import override_settings
from django.utils import timezone
from rest_framework.test import APITestCase

from apps.projects.models import Archetype, DocumentKind, Project, ProjectDocument, SetupPath, Specialization
from apps.uploads.__tests__.fakes import FakeBucket
from apps.uploads.enums import UploadPurpose, UploadState
from apps.uploads.models import Upload
from apps.users.models import CustomUser

LOCAL = {
    'default': {'BACKEND': 'django.core.files.storage.FileSystemStorage'},
    'staticfiles': {'BACKEND': 'django.contrib.staticfiles.storage.StaticFilesStorage'},
}


def _project(email: str, name: str) -> tuple[CustomUser, Project]:
    user = CustomUser.objects.create_user(email=email, password='x', first_name='O')
    project = Project.objects.create(
        user=user, name=name, archetype=Archetype.STARTUP_SENIOR,
        specialization=Specialization.FULLSTACK, setup_path=SetupPath.NEW,
    )
    return user, project


@override_settings(STORAGES=LOCAL, MEDIA_ROOT=tempfile.mkdtemp())
class DocumentUploadTests(APITestCase):
    def setUp(self) -> None:
        self.user, self.project = _project('owner@example.com', 'Atlas')
        self.bucket = FakeBucket()
        for target in ('upload_attach', 'upload_grants'):
            patcher = patch(f'apps.uploads.services.{target}.Bucket', return_value=self.bucket)
            patcher.start()
            self.addCleanup(patcher.stop)
        self.client.force_authenticate(self.user)

    def _uploaded(self, name: str, content: bytes, content_type: str, *, owner_id: str | None = None) -> Upload:
        upload = Upload.objects.create(
            user=self.user, purpose=UploadPurpose.PROJECT_DOC, owner_id=owner_id or str(self.project.pk),
            key=f'project_doc/{self.project.pk}/{name}', name=name, content_type=content_type, size=len(content),
            expires_at=timezone.now() + timedelta(days=1),
        )
        default_storage.save(upload.key, ContentFile(content))
        self.bucket.arrive(upload.key, size=len(content), content_type=content_type)
        return upload

    def _upload(self, *uploads: Upload):
        return self.client.post(
            '/api/projects/documents/upload/',
            {'project_id': str(self.project.pk), 'upload_ids': [str(upload.pk) for upload in uploads]},
            format='json',
        )

    def test_should_keep_each_file_as_a_reference_doc_as_it_is(self) -> None:
        upload = self._uploaded('api-guidelines.md', b'# API guidelines\n\nVersion every route.', 'text/markdown')

        response = self._upload(upload)

        self.assertEqual(response.status_code, 201, response.data)
        [doc] = response.data
        self.assertEqual((doc['title'], doc['kind']), ('api-guidelines', DocumentKind.REFERENCE))
        self.assertEqual((doc['original_name'], doc['content_type']), ('api-guidelines.md', 'text/markdown'))
        self.assertEqual(doc['body'], '')
        self.assertTrue(doc['file_url'])
        self.assertEqual(doc['author']['name'], self.user.first_name)
        self.assertEqual(Upload.objects.get().state, UploadState.ATTACHED)

    def test_should_keep_several_files_as_several_docs(self) -> None:
        first = self._uploaded('one.txt', b'First.', 'text/plain')
        second = self._uploaded('two.txt', b'Second.', 'text/plain')

        response = self._upload(first, second)

        self.assertEqual(response.status_code, 201, response.data)
        self.assertEqual(sorted(doc['title'] for doc in response.data), ['one', 'two'])

    def test_should_refuse_a_file_uploaded_for_another_project(self) -> None:
        _, other = _project('other@example.com', 'Other')
        upload = self._uploaded('notes.md', b'Notes.', 'text/markdown', owner_id=str(other.pk))

        response = self._upload(upload)

        self.assertEqual(response.status_code, 400)
        self.assertFalse(ProjectDocument.objects.exists())

    def test_should_refuse_a_project_the_person_is_not_on(self) -> None:
        _, other = _project('other@example.com', 'Other')

        response = self.client.post(
            '/api/projects/documents/upload/',
            {'project_id': str(other.pk), 'upload_ids': ['00000000-0000-0000-0000-000000000000']},
            format='json',
        )

        self.assertEqual(response.status_code, 404)

    def test_should_grant_an_upload_only_to_someone_on_the_project(self) -> None:
        _, other = _project('other@example.com', 'Other')
        body = {'purpose': UploadPurpose.PROJECT_DOC, 'name': 'spec.pdf', 'content_type': 'application/pdf', 'size': 10}

        mine = self.client.post('/api/uploads/', {**body, 'owner_id': str(self.project.pk)}, format='json')
        theirs = self.client.post('/api/uploads/', {**body, 'owner_id': str(other.pk)}, format='json')

        self.assertEqual(mine.status_code, 201, mine.data)
        self.assertEqual(theirs.status_code, 400)

    def _replace(self, doc_id: str, upload: Upload):
        return self.client.post(
            f'/api/projects/documents/{doc_id}/replace-file/', {'upload_id': str(upload.pk)}, format='json',
        )

    def test_should_replace_an_uploaded_docs_file_and_follow_its_name(self) -> None:
        [doc] = self._upload(self._uploaded('deck-v1.pdf', b'%PDF-1', 'application/pdf')).data

        response = self._replace(doc['id'], self._uploaded('deck-v2.pdf', b'%PDF-22', 'application/pdf'))

        self.assertEqual(response.status_code, 200, response.data)
        self.assertEqual((response.data['title'], response.data['original_name']), ('deck-v2', 'deck-v2.pdf'))
        self.assertEqual((response.data['id'], response.data['size']), (doc['id'], 7))

    def test_should_keep_a_title_someone_chose_when_the_file_is_replaced(self) -> None:
        [doc] = self._upload(self._uploaded('deck-v1.pdf', b'%PDF-1', 'application/pdf')).data
        ProjectDocument.objects.filter(pk=doc['id']).update(title='Partner pitch deck')

        response = self._replace(doc['id'], self._uploaded('deck-v2.pdf', b'%PDF-22', 'application/pdf'))

        self.assertEqual(response.data['title'], 'Partner pitch deck')

    def test_should_refuse_to_replace_the_file_of_a_written_doc(self) -> None:
        doc = ProjectDocument.objects.create(project=self.project, kind=DocumentKind.OTHER, title='Notes', body='x')

        response = self._replace(str(doc.pk), self._uploaded('deck.pdf', b'%PDF-1', 'application/pdf'))

        self.assertEqual(response.status_code, 400)
