"""An installed app's audit log: every call it makes and every change made to it, kept 180 days, shown to its
workspace's admins and exportable."""

from __future__ import annotations

import csv
import io
from datetime import timedelta

from django.utils import timezone

from apps.organizations.__tests__.factories import make_user
from apps.sprints.services import TaskService
from apps.sprints.services.__tests__._factories import actor_for
from apps.studio_apps.__tests__._app_api_test_case import GRANTED, AppApiTestCase
from apps.studio_apps.__tests__._bundles import bundle_zip, manifest
from apps.studio_apps.models import AppAuditAction, AppAuditEntry, AppAuditOutcome
from apps.studio_apps.services.app_audit import AppAudit
from apps.users.serializers._utils import user_display_name


class AppAuditTests(AppApiTestCase):
    def setUp(self) -> None:
        super().setUp()
        self.ticket = TaskService().create_task(actor=actor_for(self.admin), sprint=self.sprint, title='Plan Q1')
        self.audit = f'/api/organizations/{self.workspace.pk}/apps/{self.installation.pk}/audit/'

    def _calls(self):
        return AppAuditEntry.objects.filter(installation=self.installation, action=AppAuditAction.API_CALL)

    def test_should_keep_a_read_as_a_count_with_its_person_project_and_version(self) -> None:
        self._api('get', 'tickets/', self._token())

        entry = self._calls().get()
        self.assertEqual(
            (entry.target, entry.outcome, entry.details, entry.user, entry.project, entry.app_version),
            ('GET tickets/', AppAuditOutcome.DONE, {'count': 1}, self.member, self.project, self.installation.version),
        )

    def test_should_keep_a_change_by_the_fields_it_sent_and_never_their_values(self) -> None:
        self._api('post', 'artifacts/', self._token(), {'title': 'Roadmap', 'body': 'A secret plan.'})
        self._api('patch', f'tickets/{self.ticket.pk}/', self._token(), {'title': 'Renamed'})

        made, refused = self._calls().order_by('created_at')
        self.assertEqual(
            (made.target, made.outcome, made.details), ('POST artifacts/', 'done', {'changed': ['body', 'title']})
        )
        self.assertEqual(
            (refused.target, refused.outcome), (f'PATCH tickets/{self.ticket.pk}/', AppAuditOutcome.REFUSED)
        )
        self.assertNotIn('secret', str(made.details))

    def test_should_keep_nothing_for_a_call_without_a_token(self) -> None:
        self._api('get', 'tickets/', 'not-a-token')

        self.assertFalse(self._calls().exists())

    def test_should_keep_what_admins_do_to_it_and_who_did_it(self) -> None:
        installation = f'/api/organizations/{self.workspace.pk}/apps/{self.installation.pk}/'
        self.client.patch(installation, {'status': 'suspended'}, format='json')
        self.client.patch(installation, {'status': 'active'}, format='json')
        self._publish(bundle_zip(manifest(version='1.1.0', permissions=GRANTED)), optional=['artifacts:change'])
        self.client.delete(installation)

        changes = AppAuditEntry.objects.filter(installation=self.installation).exclude(action=AppAuditAction.API_CALL)
        self.assertEqual(
            [(entry.action, entry.user) for entry in changes.order_by('created_at')],
            [
                (AppAuditAction.INSTALLED, self.admin),
                (AppAuditAction.SUSPENDED, self.admin),
                (AppAuditAction.RESUMED, self.admin),
                (AppAuditAction.UPDATED, self.admin),
                (AppAuditAction.REMOVED, self.admin),
            ],
        )
        self.assertEqual(changes.get(action=AppAuditAction.UPDATED).details, {'from': '1.0.0', 'to': '1.1.0'})

    def test_should_show_admins_the_log_newest_first_and_narrowed(self) -> None:
        self._api('get', 'tickets/', self._token())
        self._api('patch', f'tickets/{self.ticket.pk}/', self._token(), {'title': 'Renamed'})

        listed = self.client.get(self.audit).data['results']
        refused = self.client.get(f'{self.audit}?outcome=refused').data['results']

        self.assertEqual([entry['action'] for entry in listed], ['api_call', 'api_call', 'installed'])
        self.assertEqual(
            (listed[0]['user'], listed[0]['project'], listed[0]['version']),
            (user_display_name(self.member), self.project.name, '1.0.0'),
        )
        self.assertEqual([entry['target'] for entry in refused], [f'PATCH tickets/{self.ticket.pk}/'])

    def test_should_find_changes_before_paginating_even_when_newer_calls_fill_the_first_page(self) -> None:
        for action in (AppAuditAction.API_CALL, AppAuditAction.TOOL_CALL, AppAuditAction.AI_CALL):
            AppAuditEntry.objects.create(installation=self.installation, action=action)

        changes = self.client.get(f'{self.audit}?changes_only=true&page_size=1').data
        unfiltered = self.client.get(f'{self.audit}?changes_only=false&page_size=1').data

        self.assertEqual(changes['count'], 1)
        self.assertEqual([entry['action'] for entry in changes['results']], ['installed'])
        self.assertEqual(unfiltered['count'], 4)
        self.assertEqual([entry['action'] for entry in unfiltered['results']], ['ai_call'])

    def test_should_show_the_log_to_the_workspaces_admins_only(self) -> None:
        self.client.force_authenticate(make_user('outsider@example.com'))

        self.assertIn(self.client.get(self.audit).status_code, (403, 404))
        self.assertIn(self.client.get(f'{self.audit}export/').status_code, (403, 404))

    def test_should_export_the_log_as_csv(self) -> None:
        self._api('get', 'tickets/', self._token())

        response = self.client.get(f'{self.audit}export/')

        self.assertEqual(response['Content-Type'], 'text/csv')
        self.assertIn('acme.roadmap-audit.csv', response['Content-Disposition'])
        rows = list(csv.DictReader(io.StringIO(response.content.decode())))
        self.assertEqual(
            [(row['action'], row['target']) for row in rows], [('api_call', 'GET tickets/'), ('installed', '')]
        )
        self.assertEqual(rows[0]['details'], '{"count": 1}')

    def test_should_forget_entries_older_than_180_days(self) -> None:
        self._api('get', 'tickets/', self._token())
        old = self._calls().get()
        AppAuditEntry.objects.filter(pk=old.pk).update(created_at=timezone.now() - timedelta(days=181))

        self.assertEqual(AppAudit().purge(), 1)
        self.assertTrue(AppAuditEntry.objects.filter(action=AppAuditAction.INSTALLED).exists())
