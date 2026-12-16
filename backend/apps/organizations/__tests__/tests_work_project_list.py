"""The Projects page's list: every project for someone who runs them, only their own for anyone else, active or
archived, searched by name, each with whether it is still being set up and whether the reader is on it."""

from __future__ import annotations

from datetime import timedelta

from django.utils import timezone
from rest_framework.test import APITestCase

from apps.projects.models import Project, ProjectMembership, ProjectStatus, SetupPath, SetupStatus

from apps.organizations.enums import OrganizationKind
from apps.organizations.__tests__.factories import make_academy, make_enrollment, make_user


class WorkProjectListTests(APITestCase):
    def setUp(self) -> None:
        self.team = make_academy(name='Forge', slug='forge')
        self.team.kind = OrganizationKind.TEAM
        self.team.save(update_fields=['kind'])
        self.owner = self.team.managers.first().user
        self.url = f'/api/organizations/{self.team.pk}/work-projects/'

    def project(self, name: str, *people, status=ProjectStatus.ACTIVE, setup=SetupStatus.COMPLETE) -> Project:
        project = Project.objects.create(
            user=self.owner, organization=self.team, name=name, setup_path=SetupPath.NEW, status=status, setup_status=setup,
        )
        for person in people:
            ProjectMembership.objects.create(project=project, user=person)
        return project

    def get(self, user, **params) -> dict:
        self.client.force_authenticate(user)
        return self.client.get(self.url, params).json()

    def test_should_list_every_project_of_the_status_asked_for_to_someone_who_runs_them(self) -> None:
        self.project('Atlas')
        self.project('Unfinished', setup=SetupStatus.INCOMPLETE)
        self.project('Old', status=ProjectStatus.ARCHIVED)

        active = self.get(self.owner, status='active')
        archived = self.get(self.owner, status='archived')

        self.assertEqual(sorted(row['name'] for row in active['results']), ['Atlas', 'Unfinished'])
        self.assertEqual([row['name'] for row in archived['results']], ['Old'])
        self.assertEqual(active['count'], 2)

    def test_should_list_a_member_only_the_projects_they_are_on_and_say_so(self) -> None:
        dev = self.member()
        self.project('Atlas', dev)
        self.project('Ledger')

        [row] = self.get(dev)['results']

        self.assertEqual((row['name'], row['is_member']), ('Atlas', True))

    def test_should_list_the_most_recently_worked_on_first_and_untouched_ones_last(self) -> None:
        dev = self.member()
        self.project('Atlas')
        old = self.project('Ledger', dev)
        new = self.project('Beacon', dev)
        ProjectMembership.objects.filter(project=old).update(last_active_at=timezone.now() - timedelta(days=3))
        ProjectMembership.objects.filter(project=new).update(last_active_at=timezone.now())

        names = [row['name'] for row in self.get(self.owner)['results']]

        self.assertEqual(names, ['Beacon', 'Ledger', 'Atlas'])

    def test_should_say_when_a_project_is_still_being_set_up(self) -> None:
        self.project('Unfinished', setup=SetupStatus.INCOMPLETE)

        [row] = self.get(self.owner)['results']

        self.assertFalse(row['setup_complete'])

    def test_should_search_by_name(self) -> None:
        self.project('Payments')
        self.project('Atlas')

        names = [row['name'] for row in self.get(self.owner, search='pay')['results']]

        self.assertEqual(names, ['Payments'])

    def test_should_not_be_found_by_someone_outside_the_workspace(self) -> None:
        self.client.force_authenticate(make_user(email='stranger@else.dev'))

        self.assertEqual(self.client.get(self.url).status_code, 404)

    def member(self):
        user = make_user(email='dev@forge.dev')
        make_enrollment(self.team, user=user)
        return user
