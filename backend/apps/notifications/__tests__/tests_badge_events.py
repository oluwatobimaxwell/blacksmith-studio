"""Who hears that a project's sidebar badges count something new: everyone on it for its sprints, docs and notes; only
the person for their meetings, their reviews and the docs they read."""

from __future__ import annotations

from datetime import date, timedelta
from unittest import mock

from django.test import TestCase
from django.utils import timezone

from apps.ai.models import Call, CallKind, CallStatus, CallType
from apps.projects.models import ProjectDocument
from apps.sprints.models import Sprint, SprintStatus

from apps.notifications.__tests__.tests_notification_counts import _user_and_project

BUS = 'apps.notifications.services.badge_events.RealtimeBus'


class BadgeEventsTests(TestCase):
    def setUp(self) -> None:
        self.user, self.project = _user_and_project()
        patcher = mock.patch(BUS)
        self.bus = patcher.start()
        self.addCleanup(patcher.stop)

    def to_project(self) -> list[tuple]:
        return [call.args for call in self.bus.badges.publish.call_args_list]

    def to_person(self) -> list[tuple]:
        return [(*call.args, call.kwargs) for call in self.bus.badges.publish_to_user.call_args_list]

    def test_should_tell_the_project_when_a_sprint_is_written_or_deleted(self) -> None:
        sprint = Sprint.objects.create(
            project=self.project, number=1, name='S1', status=SprintStatus.PLANNED,
            start_date=date.today(), end_date=date.today() + timedelta(days=7),
        )
        sprint.delete()

        self.assertEqual(self.to_project(), [(self.project.id, 'changed')] * 2)

    def test_should_say_nothing_when_a_save_names_only_fields_no_badge_counts(self) -> None:
        sprint = Sprint.objects.create(
            project=self.project, number=1, name='S1', status=SprintStatus.PLANNED,
            start_date=date.today(), end_date=date.today() + timedelta(days=7),
        )
        self.bus.reset_mock()

        sprint.save(update_fields=['name'])
        sprint.status = SprintStatus.ACTIVE
        sprint.save(update_fields=['status'])

        self.assertEqual(self.to_project(), [(self.project.id, 'changed')])

    def test_should_tell_only_the_reader_when_they_read_a_doc(self) -> None:
        doc = ProjectDocument.objects.create(project=self.project, kind="requirements", title="Brief", body="x")
        self.bus.reset_mock()

        doc.mark_read(self.user)

        self.assertEqual(self.to_project(), [])
        self.assertEqual(self.to_person(), [(self.user.id, 'changed', {'project_id': str(self.project.id)})])

    def test_should_tell_the_person_about_their_scheduled_meetings_only(self) -> None:
        Call.objects.create(user=self.user, project=self.project, kind=CallKind.GROUP, type=CallType.INSTANT,
                            status=CallStatus.IN_PROGRESS)
        Call.objects.create(user=self.user, project=self.project, kind=CallKind.GROUP, type=CallType.SCHEDULED,
                            status=CallStatus.SCHEDULED, scheduled_at=timezone.now() + timedelta(hours=1))

        self.assertEqual(self.to_person(), [(self.user.id, 'changed', {'project_id': str(self.project.id)})])
