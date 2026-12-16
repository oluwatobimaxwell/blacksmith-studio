"""A workspace's work and infrastructure: every live project for someone who runs its projects, only their own for
anyone else, each with its running sprint, its lasting environments and its open pull requests by review state."""

from __future__ import annotations

from datetime import date, timedelta

from django.utils import timezone
from rest_framework.test import APITestCase

from apps.deployments.models import DeploySetup, DeployTarget
from apps.github.models import PullRequest, ReviewRound
from apps.projects.models import Project, ProjectMembership, SetupPath, SetupStatus
from apps.sprints.models import Sprint, SprintStatus, Task, TaskStatus

from apps.organizations.enums import OrganizationKind
from apps.organizations.__tests__.factories import make_academy, make_enrollment, make_user


class WorkOverviewTests(APITestCase):
    def setUp(self) -> None:
        self.team = make_academy(name='Forge', slug='forge')
        self.team.kind = OrganizationKind.TEAM
        self.team.save(update_fields=['kind'])
        self.owner = self.team.managers.first().user
        self.url = f'/api/organizations/{self.team.pk}/work-overview/'

    def project(self, name: str, *people, live: bool = True) -> Project:
        project = Project.objects.create(
            user=self.owner, organization=self.team, name=name, setup_path=SetupPath.NEW,
            setup_status=SetupStatus.COMPLETE if live else SetupStatus.INCOMPLETE,
        )
        for person in people:
            ProjectMembership.objects.create(project=project, user=person)
        return project

    def sprint(self, project: Project) -> Sprint:
        return Sprint.objects.create(
            project=project, number=2, name='Second', status=SprintStatus.ACTIVE,
            start_date=date.today() - timedelta(days=3), end_date=date.today() + timedelta(days=4),
        )

    def member(self, email: str):
        user = make_user(email=email)
        make_enrollment(self.team, user=user)
        return user

    def get(self, user) -> dict:
        self.client.force_authenticate(user)
        return self.client.get(self.url).json()

    def test_should_show_every_live_project_to_someone_who_runs_them(self) -> None:
        self.project('Atlas')
        self.project('Ledger')
        self.project('Unfinished', live=False)

        names = sorted(project['name'] for project in self.get(self.owner)['projects'])

        self.assertEqual(names, ['Atlas', 'Ledger'])

    def test_should_show_a_member_only_the_projects_they_are_on(self) -> None:
        dev = self.member('dev@forge.dev')
        self.project('Atlas', dev)
        self.project('Ledger')

        names = [project['name'] for project in self.get(dev)['projects']]

        self.assertEqual(names, ['Atlas'])

    def test_should_not_be_found_by_someone_outside_the_workspace(self) -> None:
        self.client.force_authenticate(make_user(email='stranger@else.dev'))

        self.assertEqual(self.client.get(self.url).status_code, 404)

    def test_should_read_the_running_sprint_and_its_tasks(self) -> None:
        sprint = self.sprint(self.project('Atlas'))
        Task.objects.create(sprint=sprint, title='Done', status=TaskStatus.DONE)
        Task.objects.create(sprint=sprint, title='Next', status=TaskStatus.TODO)
        Task.objects.create(sprint=sprint, title='Dropped', status=TaskStatus.CANCELLED)

        [project] = self.get(self.owner)['projects']

        self.assertEqual(project['sprint']['number'], 2)
        self.assertEqual((project['sprint']['tasks_done'], project['sprint']['tasks_total']), (1, 2))

    def test_should_count_open_pull_requests_by_review_state(self) -> None:
        project = self.project('Atlas')
        sprint = self.sprint(project)
        for number, status in ((1, 'open'), (2, 'open'), (3, 'draft'), (4, 'merged')):
            task = Task.objects.create(sprint=sprint, title=f'PR {number}', status=TaskStatus.IN_REVIEW, github_pr_number=number)
            pr = PullRequest.objects.create(project=project, task=task, pr_number=number, status=status)
            if number == 1:
                ReviewRound.objects.create(pull_request=pr, result='approved', posted_at=timezone.now())

        [row] = self.get(self.owner)['projects']

        self.assertEqual(row['pull_requests'], {'approved': 1, 'changes': 0, 'review': 1, 'draft': 1})

    def test_should_list_lasting_environments_production_first_without_feature_ones(self) -> None:
        project = self.project('Atlas')
        setup = DeploySetup.objects.create(project=project)
        DeployTarget.objects.create(setup=setup, name='Staging', kind='staging')
        DeployTarget.objects.create(setup=setup, name='Previews', kind='feature')
        DeployTarget.objects.create(setup=setup, name='Production', kind='production')

        [row] = self.get(self.owner)['projects']

        self.assertEqual([env['name'] for env in row['environments']], ['Production', 'Staging'])
        self.assertNotIn('removal', row['environments'][0])
