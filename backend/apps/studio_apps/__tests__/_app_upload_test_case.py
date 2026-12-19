"""`AppUploadTestCase` — a team workspace with an admin who uploads app bundles, its bucket faked."""

from __future__ import annotations

from datetime import timedelta
from unittest.mock import patch

from django.core.files.base import ContentFile
from django.core.files.storage import default_storage
from django.test import override_settings
from django.utils import timezone
from rest_framework.test import APITestCase

from apps.organizations.__tests__.factories import make_manager, make_user, make_workspace
from apps.organizations.enums import ManagerRole, OrganizationKind
from apps.sprints.services.__tests__._factories import seed_project
from apps.uploads.__tests__.fakes import FakeBucket
from apps.uploads.enums import UploadPurpose
from apps.uploads.models import Upload
from apps.uploads.services.upload_attach import UploadAttach

STORAGE = {
    'default': {'BACKEND': 'django.core.files.storage.InMemoryStorage'},
    'staticfiles': {'BACKEND': 'django.contrib.staticfiles.storage.StaticFilesStorage'},
}


@override_settings(APPS_DOMAIN='apps.test', STORAGES=STORAGE, ALLOWED_HOSTS=['testserver', '.apps.test'])
class AppUploadTestCase(APITestCase):
    def setUp(self) -> None:
        self.workspace = make_workspace(OrganizationKind.TEAM)
        self.admin = make_user('admin@example.com')
        make_manager(self.workspace, user=self.admin, role=ManagerRole.ADMIN)
        self.client.force_authenticate(self.admin)
        self.bucket = FakeBucket()
        patcher = patch(
            'apps.studio_apps.services.bundle_opener.UploadAttach', return_value=UploadAttach(bucket=self.bucket)
        )
        patcher.start()
        self.addCleanup(patcher.stop)
        patcher = patch('apps.studio_apps.services.app_hosting.Bucket.configured', return_value=True)
        patcher.start()
        self.addCleanup(patcher.stop)

    def _upload(self, data: bytes, *, workspace=None, user=None) -> Upload:
        workspace = workspace or self.workspace
        upload = Upload.objects.create(
            user=user or self.admin,
            purpose=UploadPurpose.APP_BUNDLE,
            owner_id=str(workspace.pk),
            key=f'app_bundle/workspace-{workspace.pk}/{len(data)}-{timezone.now().timestamp()}/bundle.zip',
            name='bundle.zip',
            content_type='application/zip',
            size=len(data),
            expires_at=timezone.now() + timedelta(days=1),
        )
        default_storage.save(upload.key, ContentFile(data))
        self.bucket.arrive(upload.key, size=len(data), content_type='application/zip')
        return upload

    def _publish(self, data: bytes, *, workspace=None, user=None, **chosen):
        workspace = workspace or self.workspace
        upload = self._upload(data, workspace=workspace, user=user)
        return self.client.post(
            f'/api/organizations/{workspace.pk}/apps/bundles/', {'upload': str(upload.pk), **chosen}, format='json'
        )

    def _project(self):
        project = seed_project(make_user('member@example.com'))
        project.organization = self.workspace
        project.save(update_fields=['organization'])
        return project
