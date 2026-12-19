"""`AppEventsTestCase` — the backend test case's app published again as 1.2.0, sent ticket events, its backend running
and its first events cleared, with deliveries kept from Celery."""

from __future__ import annotations

from unittest import mock

from apps.sprints.models import Task
from apps.sprints.services import TaskService
from apps.sprints.services.__tests__._factories import actor_for

from apps.studio_apps.__tests__._app_api_test_case import GRANTED
from apps.studio_apps.__tests__._app_backend_test_case import FILES, SERVER, AppBackendTestCase
from apps.studio_apps.__tests__._bundles import bundle_zip, manifest
from apps.studio_apps.models import AppEvent


class AppEventsTestCase(AppBackendTestCase):
    def setUp(self) -> None:
        super().setUp()
        self.scheduled = mock.patch('apps.studio_apps.tasks.deliver_app_events.delay').start()
        self.addCleanup(mock.patch.stopall)
        self._publish(
            bundle_zip(manifest(version='1.2.0', permissions=GRANTED, server=SERVER, events=['tickets']), FILES),
            optional=['artifacts:change'],
        )
        self.installation.refresh_from_db()
        self.runner.bring_up(self.installation)
        AppEvent.objects.all().delete()

    def _kinds(self) -> list[str]:
        return list(AppEvent.objects.waiting().values_list('kind', flat=True))

    def _new_ticket(self, title: str = 'Plan Q1') -> Task:
        with self.captureOnCommitCallbacks(execute=True):
            return TaskService().create_task(actor=actor_for(self.admin), sprint=self.sprint, title=title)
