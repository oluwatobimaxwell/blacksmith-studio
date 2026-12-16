"""A workspace's live previews against its plan's limit, for its plan card."""

from __future__ import annotations

from django.test import override_settings
from rest_framework.test import APITestCase

from apps.billing.__tests__.factories import make_user, set_live_preview_limit
from apps.billing.models import Subscription

from apps.previews.enums import PreviewState
from apps.previews.models import PreviewEnvironment, PreviewRelease
from apps.previews.__tests__._factories import PREVIEW_SETTINGS, PreviewedStarters, seed_starter_project


@override_settings(**PREVIEW_SETTINGS, BILLING_ENABLED=True, BILLING_MODE='plan')
class PreviewUsageTests(PreviewedStarters, APITestCase):
    def setUp(self) -> None:
        self.project = seed_starter_project()
        self.workspace = self.project.organization
        self.url = f'/api/previews/workspaces/{self.workspace.pk}/usage/'
        self.client.force_authenticate(self.workspace.created_by)

    def go_live(self, state: str = PreviewState.SLEEPING) -> None:
        environment = PreviewEnvironment.objects.create(project=self.project, slug='live', state=state)
        environment.live_release = PreviewRelease.objects.create(environment=environment, commit_sha='b' * 40, branch='main')
        environment.save(update_fields=['live_release'])

    def test_should_count_live_previews_against_the_plans_limit(self) -> None:
        set_live_preview_limit(Subscription.objects.get(organization=self.workspace).plan_slug, 3)
        self.go_live()

        response = self.client.get(self.url)

        self.assertEqual(response.status_code, 200, response.content)
        self.assertEqual(response.json(), {'running': 1, 'limit': 3})

    def test_should_not_count_a_preview_with_nothing_up(self) -> None:
        PreviewEnvironment.objects.create(project=self.project, slug='idle', state=PreviewState.IDLE)

        self.assertEqual(self.client.get(self.url).json()['running'], 0)

    def test_should_say_no_limit_when_the_plan_sets_none(self) -> None:
        set_live_preview_limit(Subscription.objects.get(organization=self.workspace).plan_slug, None)

        self.assertIsNone(self.client.get(self.url).json()['limit'])

    def test_should_keep_it_to_the_workspaces_managers(self) -> None:
        self.client.force_authenticate(make_user(email='stranger@forge.dev'))

        self.assertEqual(self.client.get(self.url).status_code, 403)
