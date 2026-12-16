"""A new user's first workspace: chosen, not made for them."""

from __future__ import annotations

from datetime import timedelta

from django.test import TestCase, override_settings
from django.utils import timezone
from rest_framework.test import APITestCase

from apps.billing.enums import SubscriptionStatus
from apps.billing.models import Subscription
from apps.projects.models import Archetype, SetupPath, Specialization
from apps.users.models import CustomUser
from config.test_runner import no_signup_workspace

from apps.organizations.enums import EnrollmentStatus, OrganizationKind
from apps.organizations.models import Enrollment, Organization
from apps.organizations.services import DefaultOrganizationService, OrganizationService


def sign_up(email: str = 'new@example.com', first_name: str = 'Ada') -> CustomUser:
    """A user as production signup makes one: no workspace."""
    with no_signup_workspace():
        return CustomUser.objects.create_user(email=email, password='hunter22', first_name=first_name)


class SignupTests(APITestCase):
    def setUp(self) -> None:
        self.user = sign_up()
        self.client.force_authenticate(self.user)

    def test_should_make_no_workspace_at_signup(self) -> None:
        self.assertFalse(Organization.objects.filter(created_by=self.user).exists())
        self.assertIsNone(DefaultOrganizationService.default_for(self.user))

    def test_should_send_someone_with_no_workspace_to_set_one_up(self) -> None:
        self.user.archetype = Archetype.CRAFT_SENIOR
        self.user.specialization = Specialization.BACKEND
        self.user.save(update_fields=['archetype', 'specialization'])

        response = self.client.post('/api/projects/', {'name': 'Harbour', 'setup_path': SetupPath.NEW}, format='json')

        self.assertEqual(response.status_code, 409, response.content)
        self.assertEqual(response.json()['code'], 'workspace_setup_required')
        self.assertFalse(Organization.objects.filter(created_by=self.user).exists())

    @override_settings(INSTANCE_APPS='')
    def test_should_set_up_a_personal_workspace_from_nothing_but_its_kind(self) -> None:
        response = self.client.post('/api/organizations/', {'kind': 'personal'}, format='json')

        self.assertEqual(response.status_code, 201, response.content)
        workspace = Organization.objects.get(pk=response.json()['id'])
        self.assertEqual((workspace.kind, workspace.slug, workspace.name), ('personal', f'workspace-{self.user.pk}', "Ada's workspace"))
        self.assertEqual(DefaultOrganizationService.default_for(self.user), workspace)

    @override_settings(INSTANCE_APPS='')
    def test_should_ask_a_school_for_its_name_and_billing_email(self) -> None:
        response = self.client.post('/api/organizations/', {'kind': 'school'}, format='json')

        self.assertEqual(response.status_code, 400)
        self.assertEqual(set(response.json()), {'name'})

    def test_should_set_up_a_team_with_its_name_and_billing_email(self) -> None:
        response = self.client.post(
            '/api/organizations/', {'kind': 'team', 'name': 'Forge', 'billing_email': 'pay@forge.dev'}, format='json',
        )

        self.assertEqual(response.status_code, 201, response.content)
        workspace = Organization.objects.get(pk=response.json()['id'])
        self.assertEqual((workspace.kind, workspace.name), ('team', 'Forge'))

    def test_should_treat_an_invited_learner_as_set_up_in_the_school(self) -> None:
        school = OrganizationService().create_workspace(
            owner=CustomUser.objects.create_user(email='owner@example.com', password='x'),
            kind=OrganizationKind.SCHOOL, name='Lagos Code', billing_email='b@example.com',
        )
        Enrollment.objects.create(organization=school, user=self.user, status=EnrollmentStatus.ACTIVE)

        self.assertEqual(DefaultOrganizationService.default_for(self.user), school)


class TrialTests(TestCase):
    def setUp(self) -> None:
        self.user = sign_up()

    def make(self, kind: str, owner=None) -> Subscription:
        org = OrganizationService().create_workspace(
            owner=owner or self.user, kind=kind, name='W', billing_email='b@example.com',
        )
        return Subscription.objects.get(organization=org)

    def test_should_start_a_personal_workspace_on_its_trial(self) -> None:
        sub = self.make('personal')

        self.assertEqual((sub.plan_slug, sub.status), ('trial', SubscriptionStatus.TRIALING))
        self.assertAlmostEqual(
            (sub.trial_end - timezone.now()).total_seconds(), timedelta(days=7).total_seconds(), delta=60,
        )

    def test_should_start_a_team_on_credits_with_nothing_to_choose(self) -> None:
        from apps.billing.services import BillingSubjectService, WorkspaceStanding

        sub = self.make('team', owner=sign_up(email='team@example.com'))

        self.assertEqual((sub.plan_slug, sub.status, sub.trial_end), ('', SubscriptionStatus.ACTIVE, None))
        self.assertEqual(WorkspaceStanding(BillingSubjectService().for_organization(sub.organization)).refusal_code, '')

    def test_should_start_a_hiring_workspace_on_its_free_plan(self) -> None:
        from apps.billing.services import BillingSubjectService, WorkspaceStanding

        sub = self.make('hiring', owner=sign_up(email='hiring@example.com'))

        self.assertEqual((sub.plan_slug, sub.status, sub.expired_at), ('hiring_free', SubscriptionStatus.ACTIVE, None))
        self.assertEqual(WorkspaceStanding(BillingSubjectService().for_organization(sub.organization)).refusal_code, '')

    def test_should_keep_the_persons_trial_for_a_personal_workspace(self) -> None:
        self.make('school')

        personal = self.make('personal')

        self.assertEqual(personal.status, SubscriptionStatus.TRIALING)

    def test_should_give_a_person_one_trial_of_each_kind(self) -> None:
        self.make('personal')

        second = self.make('personal')
        school = self.make('school')
        second_school = self.make('school')

        self.assertEqual((second.plan_slug, second.status, second.trial_end), ('personal_free', SubscriptionStatus.ACTIVE, None))
        self.assertEqual((school.plan_slug, school.status), ('school_trial', SubscriptionStatus.TRIALING))
        self.assertAlmostEqual(
            (school.trial_end - timezone.now()).total_seconds(), timedelta(days=30).total_seconds(), delta=60,
        )
        self.assertEqual((second_school.status, second_school.trial_end), (SubscriptionStatus.EXPIRED, None))

    def test_should_tell_the_app_which_trials_are_used(self) -> None:
        from apps.users.serializers import UserSerializer

        self.assertEqual(UserSerializer(self.user).data['used_trial_kinds'], [])
        self.make('personal')
        self.assertEqual(UserSerializer(self.user).data['used_trial_kinds'], ['personal'])
