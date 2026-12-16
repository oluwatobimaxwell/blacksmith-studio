"""`ProjectDailySummaryListView` — the admin daily-summary feed reads
`organization.projects` directly and is gated by the org capability."""

from __future__ import annotations

from datetime import date

from django.urls import reverse
from rest_framework.test import APITestCase

from apps.organizations.enums import ManagerRole, ManagerStatus
from apps.organizations.models import Organization, OrganizationManager
from apps.sprints.__tests__.factories import make_project, make_user

from apps.standups.models import DeveloperDailySummary


class ProjectDailySummaryFeedViewTests(APITestCase):
    def setUp(self) -> None:
        self.owner = make_user(email='owner@x.io')
        self.project = make_project(self.owner)
        self.org = self.project.organization
        OrganizationManager.objects.update_or_create(
            organization=self.org, user=self.owner,
            defaults={'role': ManagerRole.OWNER, 'status': ManagerStatus.ACTIVE},
        )
        DeveloperDailySummary.objects.create(
            organization=self.org, project=self.project, user=self.owner,
            summary_date=date(2026, 5, 10),
            shipped='Merged the auth PR', blocked='', next_up='Write tests',
            source_stats={'prs_merged': 1},
        )
        self.url = reverse(
            'organization-project-daily-summaries',
            kwargs={'org_id': self.org.id, 'project_id': self.project.id},
        )

    def test_should_return_the_projects_daily_summaries_for_a_manager(self) -> None:
        self.client.force_authenticate(self.owner)
        response = self.client.get(self.url)
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data['count'], 1)
        row = response.data['results'][0]
        self.assertEqual(row['shipped'], 'Merged the auth PR')
        self.assertEqual(row['developer']['email'], 'owner@x.io')

    def test_should_return_the_feed_for_an_instructor(self) -> None:
        # The feed is a member-insight read — instructors
        # (can_manage_members) can see it too.
        instructor = make_user(email='instructor@x.io')
        OrganizationManager.objects.create(
            organization=self.org, user=instructor,
            role=ManagerRole.INSTRUCTOR, status=ManagerStatus.ACTIVE,
        )
        self.client.force_authenticate(instructor)
        response = self.client.get(self.url)
        self.assertEqual(response.status_code, 200)

    def test_should_forbid_a_non_manager(self) -> None:
        outsider = make_user(email='outsider@x.io')
        self.client.force_authenticate(outsider)
        response = self.client.get(self.url)
        self.assertEqual(response.status_code, 403)
