"""Digest building + delivery — the team roll-up, the single morning
digest that carries it, and idempotent dispatch."""

from __future__ import annotations

from datetime import date

from django.test import TestCase

from apps.notifications.handlers import get_handler_class
from apps.notifications.models import NotificationReceipt
from apps.notifications.tasks import deliver_org_morning_digest
from apps.projects.models import ProjectStatus, SetupStatus
from apps.sprints.__tests__.factories import make_project, make_user

from apps.standups.models import DeveloperDailySummary
from apps.standups.services import DigestBuilder

_QUIET_DAY = date(2026, 1, 1)


class _Fixture(TestCase):
    def setUp(self) -> None:
        self.owner = make_user(email='dev@x.io')
        self.project = make_project(self.owner)
        self.project.status = ProjectStatus.ACTIVE
        self.project.setup_status = SetupStatus.COMPLETE
        self.project.save(update_fields=['status', 'setup_status'])
        self.org = self.project.organization
        self.day = date(2026, 5, 10)
        self.summary = DeveloperDailySummary.objects.create(
            organization=self.org, project=self.project, user=self.owner,
            summary_date=self.day,
            shipped='Merged the auth PR', blocked='', next_up='Write tests',
            source_stats={'prs_merged': 1},
        )


class DigestBuilderTests(_Fixture):
    def test_should_reflect_activity_in_the_team_digest(self) -> None:
        context = DigestBuilder().team_digest(
            organization=self.org, summary_date=self.day,
        )
        self.assertEqual(context['developer_count'], 1)
        self.assertEqual(len(context['rows']), 1)

    def test_should_carry_next_up_on_team_rows(self) -> None:
        # `next_up` used to live only on the deleted personal recap.
        # Teammates need it to avoid colliding with claimed work.
        context = DigestBuilder().team_digest(
            organization=self.org, summary_date=self.day,
        )
        row = context['rows'][0]
        self.assertEqual(row['next_up'], 'Write tests')
        self.assertEqual(row['shipped'], 'Merged the auth PR')
        self.assertEqual(row['stats_line'], '1 PR merged')
        self.assertEqual(row['developer_id'], str(self.owner.pk))

    def test_should_be_empty_on_a_quiet_day(self) -> None:
        context = DigestBuilder().team_digest(
            organization=self.org, summary_date=_QUIET_DAY,
        )
        self.assertEqual(context['developer_count'], 0)
        self.assertEqual(context['rows'], [])


class MorningDigestDeliveryTests(_Fixture):
    def test_should_dispatch_one_digest_per_teammate(self) -> None:
        result = deliver_org_morning_digest(
            str(self.org.id), self.day.isoformat(),
        )
        self.assertEqual(result['digests_sent'], 1)
        self.assertTrue(
            NotificationReceipt.objects.filter(
                event_kind='morning_digest', user=self.owner,
            ).exists()
        )

    def test_should_reach_members_who_are_not_managers(self) -> None:
        # The roll-up used to go to org managers only. Membership on an
        # active project is now what earns the digest, so a plain
        # teammate gets it too.
        from apps.projects.models import ProjectMembership

        teammate = make_user(email='teammate@x.io')
        ProjectMembership.objects.create(project=self.project, user=teammate)

        deliver_org_morning_digest(str(self.org.id), self.day.isoformat())
        self.assertTrue(
            NotificationReceipt.objects.filter(
                event_kind='morning_digest', user=teammate,
            ).exists()
        )

    def test_should_stay_quiet_when_every_section_is_empty(self) -> None:
        result = deliver_org_morning_digest(
            str(self.org.id), _QUIET_DAY.isoformat(),
        )
        self.assertEqual(result['digests_sent'], 0)
        self.assertEqual(result['skipped_quiet'], 1)
        self.assertFalse(
            NotificationReceipt.objects.filter(
                event_kind='morning_digest',
            ).exists()
        )

    def test_should_be_idempotent_on_rerun(self) -> None:
        deliver_org_morning_digest(str(self.org.id), self.day.isoformat())
        before = NotificationReceipt.objects.count()
        deliver_org_morning_digest(str(self.org.id), self.day.isoformat())
        self.assertEqual(NotificationReceipt.objects.count(), before)

    def test_should_render_the_team_summary_in_the_email(self) -> None:
        deliver_org_morning_digest(str(self.org.id), self.day.isoformat())
        receipt = NotificationReceipt.objects.get(
            event_kind='morning_digest', user=self.owner,
        )
        payload = get_handler_class('morning_digest')(receipt).render()
        self.assertIn('Merged the auth PR', payload.email_html)
        self.assertIn('1 PR merged', payload.email_html)
        self.assertIn('Write tests', payload.email_html)
        # The reader should be able to find themselves in the roll-up.
        self.assertIn('(you)', payload.email_html)
