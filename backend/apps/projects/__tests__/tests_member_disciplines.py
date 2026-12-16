"""A Studio member says what they do on joining, engineering or not: an engineering discipline sets their focus, any other
leaves the code to the rest. The owner can change it, and the agents never hand code tickets to somebody whose work is
not the code."""

from __future__ import annotations

from django.test import SimpleTestCase
from rest_framework import status
from rest_framework.test import APITestCase

from apps.ai.services.ticket_planning.team_builder import TeamBuilder
from apps.organizations.__tests__.factories import make_academy
from apps.organizations.enums import OrganizationKind
from apps.projects.models import TEAM_ARCHETYPE, Project, ProjectMembership, SetupPath, SetupStatus, Specialization
from apps.projects.models.project import project_specializations
from apps.organizations.disciplines import BUILT_IN_DISCIPLINES, Disciplines
from apps.users.models import CustomUser


class BuiltInRolesTests(SimpleTestCase):
    def test_should_have_a_role_for_every_focus_a_project_may_name(self) -> None:
        engineering = {discipline.focus for discipline in BUILT_IN_DISCIPLINES if discipline.writes_code}
        self.assertEqual(engineering, set(project_specializations()))

    def test_should_give_each_role_its_own_key(self) -> None:
        keys = [discipline.key for discipline in BUILT_IN_DISCIPLINES]
        self.assertEqual(len(keys), len(set(keys)))

    def test_should_say_only_engineering_roles_write_code(self) -> None:
        self.assertTrue(Disciplines.of_workspace(None).get('backend').writes_code)
        self.assertFalse(Disciplines.of_workspace(None).get('marketing').writes_code)


class MemberDisciplineFlowTests(APITestCase):
    def setUp(self) -> None:
        self.owner = CustomUser.objects.create_user(email='own@example.com', password='hunter22', first_name='Own')
        self.team = make_academy(owner=self.owner, kind=OrganizationKind.TEAM)
        self.project = Project.objects.create(
            user=self.owner, organization=self.team, name='Payments', archetype=TEAM_ARCHETYPE,
            specialization=Specialization.BACKEND, setup_path=SetupPath.EXISTING, repo_full_name='own/payments',
            setup_status=SetupStatus.COMPLETE,
        )
        self.member = CustomUser.objects.create_user(email='mo@example.com', password='hunter22', first_name='Mo')
        ProjectMembership.objects.create(project=self.project, user=self.member)

    def membership(self) -> ProjectMembership:
        return ProjectMembership.objects.get(project=self.project, user=self.member)

    def join(self, discipline: str):
        self.client.force_authenticate(self.member)
        return self.client.post(f'/api/projects/{self.project.pk}/membership/setup/', {'discipline': discipline}, format='json')

    def test_should_list_the_roles_in_order(self) -> None:
        self.client.force_authenticate(self.member)
        response = self.client.get(f'/api/projects/{self.project.pk}/disciplines/')

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual([row['key'] for row in response.data], [discipline.key for discipline in BUILT_IN_DISCIPLINES])
        self.assertIn({'key': 'sales', 'label': 'Sales', 'focus': '', 'description': '', 'writes_code': False}, response.data)

    def test_should_set_the_focus_an_engineering_role_names(self) -> None:
        response = self.join('frontend')

        self.assertEqual(response.status_code, status.HTTP_200_OK, response.data)
        self.assertEqual((self.membership().discipline, self.membership().specialization), ('frontend', 'frontend'))

    def test_should_keep_a_role_beyond_engineering_and_show_it_on_the_roster(self) -> None:
        self.assertEqual(self.join('marketing').status_code, status.HTTP_200_OK)

        self.assertEqual(self.membership().discipline, 'marketing')
        roster = self.client.get(f'/api/projects/{self.project.pk}/members/').data
        mine = next(row for row in roster if row['user']['id'] == self.member.pk)
        self.assertEqual((mine['discipline'], mine['discipline_label']), ('marketing', 'Marketing'))

    def test_should_refuse_a_role_that_does_not_exist(self) -> None:
        self.assertEqual(self.join('astronaut').status_code, status.HTTP_400_BAD_REQUEST)

    def test_should_let_the_owner_change_a_members_role(self) -> None:
        self.join('marketing')
        self.client.force_authenticate(self.owner)
        url = f'/api/projects/{self.project.pk}/members/{self.membership().pk}/'

        response = self.client.patch(url, {'discipline': 'mobile'}, format='json')

        self.assertEqual(response.status_code, status.HTTP_200_OK, response.data)
        self.assertEqual((self.membership().discipline, self.membership().specialization), ('mobile', 'mobile'))

    def test_should_refuse_a_member_changing_somebody_elses_role(self) -> None:
        owner_row = ProjectMembership.objects.get(project=self.project, user=self.owner)
        self.client.force_authenticate(self.member)

        response = self.client.patch(
            f'/api/projects/{self.project.pk}/members/{owner_row.pk}/', {'discipline': 'sales'}, format='json',
        )

        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)

    def test_should_drop_the_old_role_when_the_focus_changes_on_its_own(self) -> None:
        self.join('frontend')

        response = self.client.post(
            f'/api/projects/{self.project.pk}/membership/setup/', {'specialization': 'mobile'}, format='json',
        )

        self.assertEqual(response.status_code, status.HTTP_200_OK, response.data)
        self.assertEqual(self.membership().discipline, '')
        self.assertEqual(Disciplines.of(self.membership(), self.project).key, 'mobile')

    def test_should_name_a_focus_that_is_no_role_by_its_own_label(self) -> None:
        membership = self.membership()
        self.project.specialization = Specialization.SYSTEM_DESIGN

        self.assertEqual(Disciplines.label_of(membership, self.project), Specialization.SYSTEM_DESIGN.label)

    def test_should_leave_somebody_in_sales_out_of_the_ticket_plan(self) -> None:
        self.join('sales')

        handles = {member.handle for member in TeamBuilder().build(project=self.project).members}

        self.assertEqual(handles, {str(self.owner.pk)})
