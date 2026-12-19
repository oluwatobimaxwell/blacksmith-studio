"""Events to an app's hosted backend: what happens to the app itself, and changes to the data areas its manifest lists
and it may read, kept with the change and posted to the backend until it takes them."""

from __future__ import annotations

import json
from datetime import timedelta
from unittest import mock

from django.utils import timezone

from apps.projects.models import DocumentKind, ProjectDocument
from apps.sprints.services import TaskService
from apps.organizations.__tests__.factories import make_user
from apps.sprints.services.__tests__._factories import actor_for, seed_project, seed_sprint

from apps.studio_apps.__tests__._app_api_test_case import GRANTED
from apps.studio_apps.__tests__._app_backend_test_case import FILES, SERVER, AppBackendTestCase
from apps.studio_apps.__tests__._app_events_test_case import AppEventsTestCase
from apps.studio_apps.__tests__._bundles import bundle_zip, manifest
from apps.studio_apps.models import AppEvent, AppEventKind, InstallationStatus, ProjectSelection
from apps.studio_apps.proxying import AppServerAnswer, AppServerUnreached, HttpBackendLink
from apps.studio_apps.services.app_event_delivery import AppEventDelivery
from apps.studio_apps.services.app_installation_service import AppInstallationService


class EventsManifestTests(AppBackendTestCase):
    def test_should_refuse_an_area_studio_sends_no_events_of(self) -> None:
        response = self._publish(bundle_zip(manifest(version='1.2.0', server=SERVER, events=['members']), FILES))

        self.assertEqual(response.status_code, 400)
        self.assertIn('areas it is sent changes of: tickets, artifacts', str(response.data))

    def test_should_refuse_events_without_a_backend_to_send_them_to(self) -> None:
        response = self._publish(bundle_zip(manifest(version='1.2.0', permissions=GRANTED, events=['tickets'])))

        self.assertIn('add a "server" to receive them', str(response.data))

    def test_should_refuse_events_of_an_area_it_does_not_ask_to_read(self) -> None:
        response = self._publish(bundle_zip(manifest(version='1.2.0', server=SERVER, events=['tickets']), FILES))

        self.assertIn('ask for "tickets:read"', str(response.data))


class LifecycleEventsTests(AppEventsTestCase):
    def test_should_tell_the_backend_it_was_installed_with_its_grant_and_projects(self) -> None:
        AppInstallationService().set_status(self.installation, InstallationStatus.REMOVED, by=None)
        AppEvent.objects.all().delete()

        self._publish(
            bundle_zip(manifest(version='1.2.0', permissions=GRANTED, server=SERVER, events=['tickets']), FILES),
            optional=['artifacts:change'],
        )

        event = AppEvent.objects.get()
        self.assertEqual(
            (event.kind, event.data),
            (
                AppEventKind.INSTALLED,
                {
                    'version': '1.2.0',
                    'granted': ['artifacts:change', 'tickets:read'],
                    'project_selection': ProjectSelection.ALL,
                    'projects': [],
                },
            ),
        )

    def test_should_tell_it_of_permissions_approved_by_an_update(self) -> None:
        self._publish(
            bundle_zip(manifest(version='1.3.0', permissions=GRANTED, server=SERVER, events=['tickets']), FILES)
        )

        event = AppEvent.objects.get()
        self.assertEqual((event.kind, event.data), (AppEventKind.PERMISSIONS_APPROVED, {'granted': ['tickets:read']}))

    def test_should_tell_it_it_was_suspended_and_resumed(self) -> None:
        service = AppInstallationService()

        service.set_status(self.installation, InstallationStatus.SUSPENDED, by=None)
        service.set_status(self.installation, InstallationStatus.SUSPENDED, by=None)
        service.set_status(self.installation, InstallationStatus.ACTIVE, by=None)

        self.assertEqual(self._kinds(), [AppEventKind.SUSPENDED, AppEventKind.RESUMED])

    def test_should_tell_it_its_projects_changed(self) -> None:
        AppInstallationService().choose_projects(
            self.installation, ProjectSelection.SELECTED, [self.project.pk], by=None
        )

        event = AppEvent.objects.get()
        self.assertEqual(
            (event.kind, event.data),
            (AppEventKind.PROJECTS_CHANGED, {'project_selection': 'selected', 'projects': [str(self.project.pk)]}),
        )

    def test_should_tell_nothing_to_an_app_without_a_backend(self) -> None:
        self._publish(bundle_zip(manifest(version='1.3.0', permissions=GRANTED)), optional=['artifacts:change'])
        self.installation.refresh_from_db()
        AppEvent.objects.all().delete()

        AppInstallationService().set_status(self.installation, InstallationStatus.SUSPENDED, by=None)

        self.assertEqual(self._kinds(), [])


class DataEventsTests(AppEventsTestCase):
    def test_should_send_a_new_ticket_as_the_api_gives_it_once_saved(self) -> None:
        ticket = self._new_ticket()

        event = AppEvent.objects.get()
        self.assertEqual((event.kind, event.project_id), (AppEventKind.TICKET_CREATED, self.project.pk))
        self.assertEqual((event.data['id'], event.data['title']), (str(ticket.pk), 'Plan Q1'))
        self.scheduled.assert_called_with(installation_id=str(self.installation.pk))

    def test_should_send_a_changed_and_a_deleted_ticket(self) -> None:
        ticket = self._new_ticket()

        with self.captureOnCommitCallbacks(execute=True):
            ticket.title = 'Plan Q2'
            ticket.save()
        ticket_id = str(ticket.pk)
        with self.captureOnCommitCallbacks(execute=True):
            ticket.delete()

        updated, deleted = AppEvent.objects.waiting()[1:]
        self.assertEqual((updated.kind, updated.data['title']), (AppEventKind.TICKET_UPDATED, 'Plan Q2'))
        self.assertEqual((deleted.kind, deleted.data), (AppEventKind.TICKET_DELETED, {'id': ticket_id}))

    def test_should_send_no_change_before_it_is_saved(self) -> None:
        TaskService().create_task(actor=actor_for(self.admin), sprint=self.sprint, title='Plan Q1')

        self.assertEqual(self._kinds(), [])

    def test_should_send_only_the_areas_its_manifest_lists(self) -> None:
        with self.captureOnCommitCallbacks(execute=True):
            ProjectDocument.objects.create(project=self.project, kind=DocumentKind.OTHER, title='Plan')

        self.assertEqual(self._kinds(), [])

    def test_should_send_none_for_a_project_it_is_not_on_for(self) -> None:
        elsewhere = seed_project(make_user('elsewhere@example.com'))
        elsewhere.organization = self.workspace
        elsewhere.save(update_fields=['organization'])
        AppInstallationService().choose_projects(self.installation, ProjectSelection.SELECTED, [elsewhere.pk], by=None)
        AppEvent.objects.all().delete()

        self._new_ticket()

        self.assertEqual(self._kinds(), [])

    def test_should_send_none_once_suspended(self) -> None:
        AppInstallationService().set_status(self.installation, InstallationStatus.SUSPENDED, by=None)
        AppEvent.objects.all().delete()

        self._new_ticket()

        self.assertEqual(self._kinds(), [])

    def test_should_send_none_for_a_ticket_of_another_workspace(self) -> None:
        with self.captureOnCommitCallbacks(execute=True):
            TaskService().create_task(
                actor=actor_for(self.admin),
                sprint=seed_sprint(seed_project(make_user('outside@example.com'))),
                title='Not here',
            )

        self.assertEqual(self._kinds(), [])


class AppEventDeliveryTests(AppEventsTestCase):
    def setUp(self) -> None:
        super().setUp()
        self.post = mock.patch.object(HttpBackendLink, 'send', return_value=self._answered(204)).start()
        self.delivery = AppEventDelivery()

    def test_should_post_each_event_oldest_first_and_let_it_go_once_taken(self) -> None:
        first = self._new_ticket('First')
        self._new_ticket('Second')

        waiting = self.delivery.deliver(self.installation.pk)

        self.assertEqual((waiting, AppEvent.objects.count()), (False, 0))
        sent = self._sent(0)
        self.assertEqual((sent.method, sent.path), ('POST', 'studio/events'))
        self.assertEqual(sent.headers['X-Studio-Event'], AppEventKind.TICKET_CREATED)
        body = json.loads(sent.body)
        self.assertEqual(
            (body['workspace_id'], body['project_id'], body['data']['id']),
            (str(self.workspace.pk), str(self.project.pk), str(first.pk)),
        )
        self.assertEqual(json.loads(self._sent(1).body)['data']['title'], 'Second')

    def test_should_keep_one_refused_and_go_on_to_the_next(self) -> None:
        self._new_ticket('First')
        self._new_ticket('Second')
        self.post.side_effect = [self._answered(500), self._answered(200)]

        waiting = self.delivery.deliver(self.installation.pk)

        self.assertEqual((waiting, AppEvent.objects.get().data['title']), (True, 'First'))

    def test_should_keep_all_while_the_backend_cannot_be_reached(self) -> None:
        self._new_ticket('First')
        self._new_ticket('Second')
        self.post.side_effect = AppServerUnreached

        waiting = self.delivery.deliver(self.installation.pk)

        self.assertEqual((waiting, AppEvent.objects.count(), self.post.call_count), (True, 2, 1))

    def test_should_send_nothing_to_a_backend_not_running(self) -> None:
        self._new_ticket()
        self.runner.stop(self.installation.backend)
        self.post.reset_mock()
        self._new_ticket('After')

        waiting = self.delivery.deliver(self.installation.pk)

        self.assertEqual((waiting, self.post.call_count), (True, 0))

    def test_should_send_what_is_waiting_before_the_backend_stops(self) -> None:
        AppInstallationService().set_status(self.installation, InstallationStatus.REMOVED, by=None)

        self.runner.bring_up(self.installation)

        self.assertEqual(json.loads(self.post.call_args.args[1].body)['type'], AppEventKind.REMOVED)
        self.assertEqual(AppEvent.objects.count(), 0)

    @staticmethod
    def _answered(status: int) -> AppServerAnswer:
        return AppServerAnswer(status=status, content_type='application/json', body=b'')

    def _sent(self, index: int):
        return self.post.call_args_list[index].args[1]

    def test_should_stop_trying_an_event_after_a_day(self) -> None:
        self._new_ticket()
        AppEvent.objects.update(created_at=timezone.now() - timedelta(days=1, minutes=1))

        waiting = self.delivery.deliver(self.installation.pk)

        self.assertEqual((waiting, self.post.call_count), (False, 0))

    def test_should_let_go_of_old_events_and_schedule_the_rest_in_its_sweep(self) -> None:
        self._new_ticket('Old')
        AppEvent.objects.update(created_at=timezone.now() - timedelta(days=2))
        self._new_ticket('New')
        self.scheduled.reset_mock()

        with self.captureOnCommitCallbacks(execute=True):
            counts = self.delivery.deliver_waiting()

        self.assertEqual(counts, {'expired': 1, 'scheduled': 1})
        self.assertEqual(AppEvent.objects.get().data['title'], 'New')
        self.scheduled.assert_called_once_with(installation_id=str(self.installation.pk))
