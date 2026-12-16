"""Surface tests for `NotificationService` — the backwards-compatible
facade over `NotificationDispatcher`.

Delivery / preference / Celery behaviour is covered by
`tests_dispatcher.py`; this module pins the call-site contract that
every legacy emitter relies on: same `notify(user=, event=,
context=)` shape, sensible default subject derivation, and stable
event enum values."""

from __future__ import annotations

from datetime import date, timedelta

from django.test import TestCase, override_settings

from apps.projects.models import (
    Archetype, Project, SetupPath, Specialization,
)
from apps.sprints.models import Sprint, SprintStatus
from apps.users.models import CustomUser

from apps.notifications.enums import NotificationEvent
from apps.notifications.models import NotificationReceipt
from apps.notifications.services import NotificationService


@override_settings(EMAIL_BACKEND='django.core.mail.backends.locmem.EmailBackend')
class NotificationServiceTests(TestCase):
    def setUp(self) -> None:
        self.user = CustomUser.objects.create_user(
            email='notify@example.com', password='x', first_name='Tobi',
        )
        self.project = Project.objects.create(
            user=self.user, name='Lendkit',
            archetype=Archetype.STARTUP_SENIOR,
            specialization=Specialization.FULLSTACK,
            setup_path=SetupPath.NEW,
        )
        self.sprint = Sprint.objects.create(
            project=self.project, number=1, name='Foundations',
            status=SprintStatus.PLANNED,
            start_date=date.today(),
            end_date=date.today() + timedelta(days=14),
        )

    def test_notify_should_create_receipt(self) -> None:
        NotificationService().notify(
            user=self.user,
            event=NotificationEvent.PROJECT_PLAN_READY,
            context={
                'project_id': str(self.project.id),
                'sprint_id': str(self.sprint.id),
            },
        )
        r = NotificationReceipt.objects.get(user=self.user)
        self.assertEqual(r.event_kind, 'project_plan_ready')
        self.assertEqual(r.subject_id, str(self.sprint.id))
        self.assertIn('development plan', r.title.lower())

    def test_notify_should_tolerate_empty_context(self) -> None:
        # No subject in the context → receipt is still written with
        # subject_id='' so the call site doesn't have to guard. The
        # handler renders a generic fallback for the title/body.
        NotificationService().notify(
            user=self.user, event=NotificationEvent.SPRINT_TASKS_DRAFTED,
        )
        r = NotificationReceipt.objects.get(
            user=self.user, event_kind='sprint_tasks_drafted',
        )
        self.assertEqual(r.subject_id, '')
        self.assertIn('sprint', r.title.lower())

    def test_event_enum_values_are_stable_strings(self) -> None:
        # Pin the wire-format strings — they live in the receipt
        # `event_kind` column, the handler registry, and (Phase 2)
        # email subject lines. Changing one is a breaking change.
        self.assertEqual(NotificationEvent.PROJECT_PLAN_READY.value, 'project_plan_ready')
        self.assertEqual(NotificationEvent.SPRINT_TASKS_DRAFTED.value, 'sprint_tasks_drafted')
        self.assertEqual(NotificationEvent.SPRINT_STARTED.value, 'sprint_started')
        self.assertEqual(NotificationEvent.NEXT_SPRINT_READY.value, 'next_sprint_ready')

    def test_derived_subject_id_picks_most_specific_id(self) -> None:
        """Regression: an earlier `_derive_subject_id` collapsed every
        DOC_PUBLISHED to `project_id`, so two distinct docs in the
        same project deduped into one receipt. Verify the derivation
        prefers the granular id when both are present."""
        from apps.notifications.services.service import _derive_subject_id

        self.assertEqual(
            _derive_subject_id(
                {'project_id': 'pa', 'document_id': 'doc-1'},
            ),
            'doc-1',
        )
        self.assertEqual(
            _derive_subject_id(
                {'project_id': 'pa', 'call_id': 'call-1'},
            ),
            'call-1',
        )
        self.assertEqual(
            _derive_subject_id(
                {
                    'project_id': 'pa', 'sprint_id': 'sp-1',
                    'result_id': 'res-1',
                },
            ),
            'res-1',
        )
        # Pure-project context still falls through to project_id.
        self.assertEqual(
            _derive_subject_id({'project_id': 'pa'}), 'pa',
        )
