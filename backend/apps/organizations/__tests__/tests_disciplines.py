"""A team workspace's admins add their own disciplines beside the built-in ones, hide built-in ones nobody uses, and delete
their own; whoever held a deleted discipline is given Other. Every project in the workspace offers what its admins chose."""

from __future__ import annotations

from rest_framework import status
from rest_framework.test import APITestCase

from apps.organizations.__tests__.factories import make_academy, make_enrollment
from apps.organizations.enums import OrganizationKind
from apps.organizations.disciplines import FALLBACK_DISCIPLINE_KEY
from apps.projects.models import TEAM_ARCHETYPE, Project, ProjectMembership, SetupPath, SetupStatus, Specialization
from apps.users.models import CustomUser


class DisciplinesTests(APITestCase):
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
        self.roles_url = f'/api/organizations/{self.team.pk}/disciplines/'

    def add_role(self, **body):
        self.client.force_authenticate(self.owner)
        return self.client.post(self.roles_url, body, format='json')

    def offered(self) -> list[str]:
        self.client.force_authenticate(self.member)
        return [row['key'] for row in self.client.get(f'/api/projects/{self.project.pk}/disciplines/').data]

    def join(self, discipline: str):
        self.client.force_authenticate(self.member)
        return self.client.post(f'/api/projects/{self.project.pk}/membership/setup/', {'discipline': discipline}, format='json')

    def membership(self) -> ProjectMembership:
        return ProjectMembership.objects.get(project=self.project, user=self.member)

    def test_should_offer_a_custom_role_on_every_project_of_the_workspace(self) -> None:
        created = self.add_role(label='Customer Success', description='Keeps customers happy.')

        self.assertEqual(created.status_code, status.HTTP_201_CREATED)
        self.assertTrue(created.data['is_custom'])
        self.assertFalse(created.data['writes_code'])
        self.assertEqual(self.offered()[-1], created.data['key'])

    def test_should_set_the_focus_of_a_custom_engineering_role(self) -> None:
        key = self.add_role(label='Platform', focus='infrastructure').data['key']

        self.assertEqual(self.join(key).status_code, status.HTTP_200_OK)
        membership = self.membership()
        self.assertEqual((membership.discipline, membership.specialization), (key, 'infrastructure'))

    def test_should_refuse_a_name_already_taken(self) -> None:
        response = self.add_role(label='marketing')

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn('already a discipline called', response.data['detail'])

    def test_should_refuse_a_focus_that_is_no_focus(self) -> None:
        self.assertEqual(self.add_role(label='Writer', focus='poetry').status_code, status.HTTP_400_BAD_REQUEST)

    def test_should_rename_a_custom_role_for_those_who_hold_it(self) -> None:
        key = self.add_role(label='Legal').data['key']
        self.join(key)

        self.client.force_authenticate(self.owner)
        self.client.patch(f'{self.roles_url}{key}/', {'label': 'Legal & Compliance'}, format='json')

        self.client.force_authenticate(self.owner)
        members = self.client.get(f'/api/projects/{self.project.pk}/members/').data
        labels = {row['email']: row['discipline_label'] for row in (members.get('results', members) if isinstance(members, dict) else members)}
        self.assertEqual(labels['mo@example.com'], 'Legal & Compliance')

    def test_should_hide_a_built_in_role_from_the_pickers(self) -> None:
        self.client.force_authenticate(self.owner)
        response = self.client.patch(f'{self.roles_url}sales/', {'is_hidden': True}, format='json')

        self.assertTrue(response.data['is_hidden'])
        self.assertNotIn('sales', self.offered())
        self.assertEqual(self.join('sales').status_code, status.HTTP_400_BAD_REQUEST)

    def test_should_keep_the_fallback_role_offered(self) -> None:
        self.client.force_authenticate(self.owner)
        response = self.client.patch(f'{self.roles_url}{FALLBACK_DISCIPLINE_KEY}/', {'is_hidden': True}, format='json')

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    def test_should_refuse_renaming_a_built_in_role(self) -> None:
        self.client.force_authenticate(self.owner)
        response = self.client.patch(f'{self.roles_url}sales/', {'label': 'Revenue'}, format='json')

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    def test_should_give_the_fallback_role_to_whoever_held_a_deleted_one(self) -> None:
        key = self.add_role(label='Legal').data['key']
        self.join(key)
        self.client.force_authenticate(self.owner)
        self.assertEqual(self.client.get(self.roles_url).data[-1]['holders'], 1)

        response = self.client.delete(f'{self.roles_url}{key}/')

        self.assertEqual(response.status_code, status.HTTP_204_NO_CONTENT)
        self.assertEqual(self.membership().discipline, FALLBACK_DISCIPLINE_KEY)
        self.assertNotIn(key, self.offered())

    def test_should_let_only_admins_manage_roles(self) -> None:
        self.client.force_authenticate(self.member)

        self.assertEqual(self.client.post(self.roles_url, {'label': 'Legal'}, format='json').status_code, status.HTTP_403_FORBIDDEN)

    def test_should_say_what_a_member_does_on_each_project_in_their_member_view(self) -> None:
        self.join('backend')

        self.client.force_authenticate(self.owner)
        rows = self.client.get(f'/api/organizations/{self.team.pk}/members/{self.member.pk}/projects/').data

        self.assertEqual([(row['project_name'], row['discipline']) for row in rows], [('Payments', 'backend')])
        self.assertEqual(rows[0]['joined_at'][:19], self.membership().created_at.isoformat()[:19])

    def test_should_say_what_each_member_does_on_the_members_list(self) -> None:
        make_enrollment(self.team, user=self.member)
        self.join('design')

        self.client.force_authenticate(self.owner)
        rows = self.client.get(f'/api/organizations/{self.team.pk}/members/work/').data['results']
        projects = next(row['projects'] for row in rows if row['user_id'] == self.member.pk)

        self.assertEqual(projects, [{'id': str(self.project.pk), 'name': 'Payments', 'discipline': 'design'}])
