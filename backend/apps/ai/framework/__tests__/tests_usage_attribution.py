"""Where a usage row says the money went, and whether that is true.

The ledger stamps `LLMUsage.organization`; `AICreditMeterService`
debits a wallet. If those two disagree, the balance drops with
nothing on the usage page to account for it, because that page
filters on `organization` or the row's `project.organization`.
"""

from __future__ import annotations

from django.test import TestCase

from apps.billing.services import BillingSubjectService
from apps.organizations.models import Organization
from apps.projects.models import (
    Archetype,
    Project,
    SetupPath,
    Specialization,
)
from apps.users.models import CustomUser

from apps.ai.models import LLMUsageKind
from apps.ai.framework.models.usage import TokenLedger
from apps.ai.framework.models.usage_scope import UsageScope


class UsageAttributionTests(TestCase):
    def setUp(self) -> None:
        self.ledger = TokenLedger()
        self.user = CustomUser.objects.create_user(
            email='apprentice@example.com', password='hunter22',
            first_name='Tobi',
        )
        # Signup seeds the personal workspace; this is the org the
        # meter falls back to when there is no project.
        self.personal = BillingSubjectService().subject_org_for_user(self.user)

    def _record(self, scope: UsageScope):
        return self.ledger.record(
            scope=scope,
            kind=LLMUsageKind.AGENT_TURN,
            provider='anthropic',
            model='claude-sonnet-5',
            input_tokens=100,
            output_tokens=20,
        )

    def _project(self, organization: Organization) -> Project:
        return Project.objects.create(
            user=self.user, name='Atlas', organization=organization,
            archetype=Archetype.STARTUP_SENIOR,
            specialization=Specialization.FULLSTACK,
            setup_path=SetupPath.NEW,
        )

    def test_should_bill_a_projectless_run_to_the_org_that_pays_for_it(
        self,
    ) -> None:
        usage = self._record(UsageScope(user=self.user))

        # The same org `for_project(user, None)` charges.
        self.assertEqual(usage.organization, self.personal)
        self.assertEqual(
            usage.organization,
            BillingSubjectService().for_project(self.user, None).organization,
        )

    def test_should_prefer_the_projects_org_over_the_callers_own(self) -> None:
        team = Organization.objects.create(
            name='Lagos Code', slug='lagos-code', created_by=self.user,
        )
        # Not the personal workspace: an apprentice working inside a
        # team project spends the team's credits, not their own.
        team_project = self._project(team)

        usage = self._record(UsageScope(user=self.user, project=team_project))

        self.assertEqual(usage.organization, team)

    def test_should_leave_an_unbilled_call_attributed_to_nobody(self) -> None:
        # `metered_turn` charges nothing without a user, so naming a
        # payer here would invent one.
        usage = self._record(UsageScope())

        self.assertIsNone(usage.organization)

    def test_should_honour_an_explicitly_named_payer(self) -> None:
        academy = Organization.objects.create(
            name='Academy', slug='academy', created_by=self.user,
        )

        usage = self._record(
            UsageScope(user=self.user, organization=academy),
        )

        self.assertEqual(usage.organization, academy)

    def test_should_not_provision_a_workspace_just_to_label_a_row(
        self,
    ) -> None:
        # Attribution runs on every LLM call. It reads; it must not
        # write a workspace into existence.
        stranger = CustomUser.objects.create_user(
            email='stranger@example.com', password='hunter22',
        )
        Organization.objects.filter(created_by=stranger).delete()
        before = Organization.objects.count()

        usage = self._record(UsageScope(user=stranger))

        self.assertIsNone(usage.organization)
        self.assertEqual(Organization.objects.count(), before)


class MultipleWorkspaceAttributionTests(TestCase):
    """A user who created more than one org. The row has to name the
    same one the meter charges, or the fix trades a null for a wrong
    answer."""

    def setUp(self) -> None:
        self.ledger = TokenLedger()
        self.user = CustomUser.objects.create_user(
            email='founder@example.com', password='hunter22',
        )
        Organization.objects.create(
            name='Second workspace', slug='second-workspace',
            created_by=self.user,
        )

    def test_should_name_the_same_org_the_meter_would_charge(self) -> None:
        usage = self.ledger.record(
            scope=UsageScope(user=self.user),
            kind=LLMUsageKind.AGENT_TURN,
            provider='anthropic',
            model='claude-sonnet-5',
            input_tokens=10,
            output_tokens=2,
        )

        charged = BillingSubjectService().for_project(self.user, None)
        self.assertEqual(usage.organization, charged.organization)
