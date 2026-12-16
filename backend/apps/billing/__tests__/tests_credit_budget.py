"""Credit budgets — scopes (org / all-members / member / all-projects /
project), the all-vs-specific override, hard-block enforcement, and the
CRUD endpoints."""

from __future__ import annotations

from django.test import TestCase, override_settings
from rest_framework.test import APITestCase

from apps.projects.models import Project

from apps.billing.models import CreditBudget
from apps.billing.services import CreditBudgetService, QuotaService
from apps.billing.__tests__.factories import (
    make_academy_subject,
    make_subject,
    make_user,
    topup_wallet,
)


def _project(user, org, name='Lendkit') -> Project:
    return Project.objects.create(
        user=user, organization=org, name=name,
        archetype='startup-senior', specialization='fullstack',
        setup_path='new',
    )


def refused_by(service, subject, amount: int, *, user=None, project=None) -> str | None:
    """The metric of the budget that refuses `amount` credits, if one does."""
    result = service.check_result(subject, user=user, project=project, amount=amount)
    return result.metric if result else None


@override_settings(BILLING_ENABLED=True, BILLING_MODE='credit')
class CreditBudgetServiceTests(TestCase):
    def setUp(self) -> None:
        self.subject = make_subject()
        self.org = self.subject.organization
        self.user = self.org.created_by
        self.svc = CreditBudgetService()

    def _record(self, amount, *, user=None, project=None) -> None:
        self.svc.record(self.subject, user=user, project=project, amount=amount)

    def _refused_by(self, amount, *, user=None, project=None) -> str | None:
        return refused_by(self.svc, self.subject, amount, user=user, project=project)

    def test_member_budget_should_block_after_limit(self) -> None:
        CreditBudget.objects.create(
            organization=self.org, scope='member', member_user=self.user,
            period_kind='day', limit=10,
        )
        self._record(6, user=self.user)
        self.assertIsNone(self._refused_by(4, user=self.user))  # 6 + 4 == 10, within
        self._record(4, user=self.user)
        self.assertEqual(self._refused_by(1, user=self.user), 'member_budget')

    def test_project_budget_should_block(self) -> None:
        project = _project(self.user, self.org)
        CreditBudget.objects.create(
            organization=self.org, scope='project', project=project,
            period_kind='month', limit=20,
        )
        self._record(20, user=self.user, project=project)
        self.assertEqual(self._refused_by(1, user=self.user, project=project), 'project_budget')

    def test_org_budget_should_block(self) -> None:
        CreditBudget.objects.create(
            organization=self.org, scope='org', period_kind='month', limit=15,
        )
        self._record(15, user=self.user)
        self.assertEqual(self._refused_by(1, user=self.user), 'org_budget')

    def test_inactive_budget_should_be_ignored(self) -> None:
        CreditBudget.objects.create(
            organization=self.org, scope='member', member_user=self.user,
            period_kind='day', limit=1, is_active=False,
        )
        self._record(50, user=self.user)
        self.assertIsNone(self._refused_by(50, user=self.user))


@override_settings(BILLING_ENABLED=True, BILLING_MODE='credit')
class AllMembersOverrideTests(TestCase):
    """`all_members` is a per-member default; a specific member budget
    overrides it for that member."""

    def setUp(self) -> None:
        self.subject = make_academy_subject(owner=make_user(email='o@a.io'))
        self.org = self.subject.organization
        self.a = make_user(email='member-a@a.io')
        self.b = make_user(email='member-b@a.io')
        self.svc = CreditBudgetService()
        self.budget = CreditBudget.objects.create(
            organization=self.org, scope='all_members',
            period_kind='day', limit=100,
        )

    def test_all_members_applies_to_each_member_independently(self) -> None:
        # A spends up to their own 100 cap; B is unaffected.
        self.svc.record(self.subject, user=self.a, project=None, amount=100)
        self.assertEqual(refused_by(self.svc, self.subject, 1, user=self.a, project=None), 'member_budget')
        # B still has their full per-member allowance.
        self.assertIsNone(refused_by(self.svc, self.subject, 100, user=self.b, project=None))

    def test_should_report_the_total_and_the_peak_apart(self) -> None:
        # The card's progress bar reads `peak`, not `total`. On an
        # `all_*` budget the limit applies to each member, so the sum
        # across members can pass it with nobody near their own cap —
        # drawing the sum against the limit would call that an
        # overspend.
        self.svc.record(self.subject, user=self.a, project=None, amount=60)
        self.svc.record(self.subject, user=self.b, project=None, amount=70)

        usage = self.svc.usage_for(self.budget)

        self.assertEqual(usage.total, 130)   # over the 100 limit...
        self.assertEqual(usage.peak, 70)     # ...yet nobody is capped
        self.assertIsNone(refused_by(self.svc, self.subject, 40, user=self.a, project=None))

    def test_should_read_the_peak_as_the_single_row_for_one_entity(
        self,
    ) -> None:
        # A specific-member budget meters one entity, so there is
        # nothing for the two numbers to disagree about.
        budget = CreditBudget.objects.create(
            organization=self.org, scope='member', member_user=self.a,
            period_kind='day', limit=500,
        )
        self.svc.record(self.subject, user=self.a, project=None, amount=80)

        usage = self.svc.usage_for(budget)

        self.assertEqual(usage.total, 80)
        self.assertEqual(usage.peak, 80)

    def test_specific_member_budget_overrides_the_default(self) -> None:
        # B gets a higher personal cap that replaces the 100 default.
        CreditBudget.objects.create(
            organization=self.org, scope='member', member_user=self.b,
            period_kind='day', limit=500,
        )
        self.svc.record(self.subject, user=self.b, project=None, amount=300)
        # 300 < 500 personal cap — allowed (would have failed the 100 default).
        self.assertIsNone(refused_by(self.svc, self.subject, 150, user=self.b, project=None))
        self.assertIsNotNone(refused_by(self.svc, self.subject, 250, user=self.b, project=None))
        # A still rides the default 100 cap.
        self.assertIsNotNone(refused_by(self.svc, self.subject, 101, user=self.a, project=None))


@override_settings(BILLING_ENABLED=True, BILLING_MODE='credit')
class AllProjectsOverrideTests(TestCase):
    def setUp(self) -> None:
        self.subject = make_academy_subject(owner=make_user(email='po@a.io'))
        self.org = self.subject.organization
        self.user = self.org.created_by
        self.p1 = _project(self.user, self.org, name='One')
        self.p2 = _project(self.user, self.org, name='Two')
        self.svc = CreditBudgetService()
        CreditBudget.objects.create(
            organization=self.org, scope='all_projects',
            period_kind='month', limit=50,
        )

    def test_all_projects_applies_per_project(self) -> None:
        self.svc.record(self.subject, user=self.user, project=self.p1, amount=50)
        self.assertEqual(refused_by(self.svc, self.subject, 1, user=self.user, project=self.p1), 'project_budget')
        # p2 untouched.
        self.assertIsNone(refused_by(self.svc, self.subject, 50, user=self.user, project=self.p2))

    def test_specific_project_overrides_default(self) -> None:
        CreditBudget.objects.create(
            organization=self.org, scope='project', project=self.p1,
            period_kind='month', limit=1000,
        )
        self.svc.record(self.subject, user=self.user, project=self.p1, amount=200)
        # p1 rides its own 1000 cap now, not the 50 default.
        self.assertIsNone(refused_by(self.svc, self.subject, 700, user=self.user, project=self.p1))


@override_settings(BILLING_ENABLED=True, BILLING_MODE='credit')
class BudgetEnforcementThroughQuotaTests(TestCase):
    def setUp(self) -> None:
        self.subject = make_subject()
        self.org = self.subject.organization
        self.user = self.org.created_by
        topup_wallet(self.subject, credits=1000)
        self.qs = QuotaService()

    def test_should_block_over_member_budget(self) -> None:
        CreditBudget.objects.create(
            organization=self.org, scope='member', member_user=self.user,
            period_kind='month', limit=10,
        )
        self.qs.spend_ai_credits(self.subject, amount=10, user=self.user)
        result = self.qs.check_ai_credits_available(self.subject, 1, user=self.user)
        self.assertEqual((result.allowed, result.metric), (False, 'member_budget'))
        self.subject.wallet.refresh_from_db()
        self.assertEqual(self.subject.wallet.purchased_balance, 990)

    def test_precheck_should_deny_over_budget(self) -> None:
        CreditBudget.objects.create(
            organization=self.org, scope='member', member_user=self.user,
            period_kind='month', limit=5,
        )
        self.qs.spend_ai_credits(self.subject, amount=5, user=self.user)
        result = self.qs.check_ai_credits_available(
            self.subject, 1, user=self.user,
        )
        self.assertFalse(result.allowed)
        self.assertEqual(result.metric, 'member_budget')


@override_settings(BILLING_ENABLED=True)
class CreditBudgetEndpointTests(APITestCase):
    def setUp(self) -> None:
        self.owner = make_user(email='owner@aca.io')
        self.subject = make_academy_subject(owner=self.owner)
        self.org = self.subject.organization
        self.client.force_authenticate(self.owner)

    def _url(self, suffix: str = '') -> str:
        return f'/api/billing/academy/{self.org.id}/budgets/{suffix}'

    def test_should_create_all_members_budget(self) -> None:
        resp = self.client.post(
            self._url(), {'scope': 'all_members', 'period_kind': 'day', 'limit': 500},
        )
        self.assertEqual(resp.status_code, 201)
        row = self.client.get(self._url()).json()[0]
        self.assertEqual(row['scope'], 'all_members')
        self.assertIsNone(row['member_user'])

    def test_should_reject_member_scope_without_member(self) -> None:
        resp = self.client.post(
            self._url(), {'scope': 'member', 'period_kind': 'month', 'limit': 100},
        )
        self.assertEqual(resp.status_code, 400)

    def test_should_reject_all_members_with_a_member(self) -> None:
        resp = self.client.post(self._url(), {
            'scope': 'all_members', 'member_user': self.owner.pk,
            'period_kind': 'month', 'limit': 100,
        })
        self.assertEqual(resp.status_code, 400)

    def test_should_patch_and_delete(self) -> None:
        created = self.client.post(
            self._url(), {'scope': 'org', 'period_kind': 'month', 'limit': 100},
        ).json()
        patched = self.client.patch(self._url(f'{created["id"]}/'), {'limit': 250})
        self.assertEqual(patched.status_code, 200)
        self.assertEqual(patched.json()['limit'], 250)
        self.assertEqual(
            self.client.delete(self._url(f'{created["id"]}/')).status_code, 204,
        )

    def test_should_reject_duplicate_scope_and_period(self) -> None:
        body = {'scope': 'all_members', 'period_kind': 'day', 'limit': 100}
        self.assertEqual(self.client.post(self._url(), body).status_code, 201)
        dup = self.client.post(self._url(), {**body, 'limit': 200})
        self.assertEqual(dup.status_code, 400)
        # A different period for the same scope is fine.
        other = self.client.post(
            self._url(), {**body, 'period_kind': 'month'},
        )
        self.assertEqual(other.status_code, 201)

    def test_should_forbid_non_manager(self) -> None:
        self.client.force_authenticate(make_user(email='nobody@x.io'))
        self.assertEqual(self.client.get(self._url()).status_code, 403)

    def test_should_allow_an_org_admin(self) -> None:
        """Admin carries the same permissions as owner across every
        surface, so it also reaches the billing endpoints that used
        to be owner+billing only."""
        from apps.organizations.enums import ManagerRole, ManagerStatus
        from apps.organizations.models import OrganizationManager

        admin_user = make_user(email='admin@aca.io')
        OrganizationManager.objects.create(
            organization=self.org,
            user=admin_user,
            role=ManagerRole.ADMIN,
            status=ManagerStatus.ACTIVE,
        )
        self.client.force_authenticate(admin_user)

        self.assertEqual(self.client.get(self._url()).status_code, 200)
        create = self.client.post(
            self._url(),
            {'scope': 'org', 'period_kind': 'month', 'limit': 500},
        )
        self.assertEqual(create.status_code, 201)
