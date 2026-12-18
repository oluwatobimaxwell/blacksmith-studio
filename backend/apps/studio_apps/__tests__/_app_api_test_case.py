"""`AppApiTestCase` — an app installed on a workspace's project with a grant, a member of that project, and calls to
Studio's API for apps with their tokens."""

from __future__ import annotations

from typing import Any

from rest_framework.test import APIClient

from apps.organizations.__tests__.factories import make_user
from apps.projects.models import ProjectMembership
from apps.sprints.services.__tests__._factories import seed_sprint

from apps.studio_apps.models import AppInstallation
from apps.studio_apps.__tests__._app_upload_test_case import AppUploadTestCase
from apps.studio_apps.__tests__._bundles import bundle_zip, manifest

#: Reads tickets; may change artifacts, which the admin grants.
GRANTED = {
    'required': [{'scope': 'tickets:read', 'reason': 'Shows the tickets.'}],
    'optional': [{'scope': 'artifacts:change', 'reason': 'Saves the plan.'}],
}


class AppApiTestCase(AppUploadTestCase):
    def setUp(self) -> None:
        super().setUp()
        self.project = self._project()
        self.sprint = seed_sprint(self.project)
        self._publish(bundle_zip(manifest(permissions=GRANTED)), optional=['artifacts:change'])
        self.installation = AppInstallation.objects.get(app__key='acme.roadmap')
        self.member = make_user('dev@example.com')
        ProjectMembership.objects.create(project=self.project, user=self.member)

    def _token(self, user: Any = None, *, read_only: bool = False, installation: Any = None) -> str:
        client = APIClient()
        client.force_authenticate(user or self.member)
        response = client.post(
            f'/api/projects/{self.project.pk}/apps/{(installation or self.installation).pk}/token/',
            {'read_only': read_only},
            format='json',
        )
        self.assertEqual(response.status_code, 200, response.content)
        return response.data['token']

    def _api(self, method: str, path: str, token: str, data: Any = None):
        client = APIClient()
        client.credentials(HTTP_AUTHORIZATION=f'AppToken {token}')
        return getattr(client, method)(f'/api/apps/2026-12/{path}', data, format='json')
