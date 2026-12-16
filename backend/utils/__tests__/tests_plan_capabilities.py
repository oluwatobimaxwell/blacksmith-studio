"""Plan capabilities: every plan includes every feature, so all that is
left to ask is the workspace's standing, refused with a 402 that says
why."""

from __future__ import annotations

from types import SimpleNamespace

from django.test import TestCase, override_settings
from rest_framework import serializers

from apps.billing.__tests__.factories import expire_workspace, make_subject, make_user, upgrade_subject_to_plan
from apps.billing.exceptions import WorkspaceExpired
from utils.capabilities import Capabilities, HasCapability


@override_settings(BILLING_ENABLED=True, BILLING_MODE='plan')
class PlanCapabilityTests(TestCase):
    def setUp(self) -> None:
        self.user = make_user(email='owner@x.io')
        self.subject = make_subject(self.user)
        upgrade_subject_to_plan(self.subject, 'plus')
        self.workspace = self.subject.organization
        self.caps = Capabilities.for_user(self.user)

    def test_should_allow_a_workspace_in_good_standing(self) -> None:
        self.assertTrue(self.caps.allows('plan.can_create', organization=self.workspace))

    def test_should_read_the_workspace_a_project_lives_in(self) -> None:
        expire_workspace(self.workspace)
        project = SimpleNamespace(organization=self.workspace)

        self.assertFalse(self.caps.allows('plan.can_create', project=project))

    def test_should_refuse_an_expired_trial_with_the_trial_ended_sentence(self) -> None:
        expire_workspace(self.workspace)

        result = self.caps.check('plan.can_create', organization=self.workspace)

        self.assertFalse(result.state)
        self.assertIn('Your trial has ended', result.reason)
        self.assertIsInstance(result.error, WorkspaceExpired)
        with self.assertRaises(WorkspaceExpired):
            self.caps.require('plan.can_create', organization=self.workspace)

    def test_should_tell_nobody_outside_the_workspace_about_it(self) -> None:
        outsider = Capabilities.for_user(make_user(email='outsider@x.io'))

        result = outsider.check('plan.can_create', organization=self.workspace)

        self.assertFalse(result.state)
        self.assertEqual(result.reason, "You aren't part of this workspace.")

    def test_should_deny_without_a_workspace_in_scope(self) -> None:
        self.assertFalse(self.caps.allows('plan.can_create'))

    def test_should_keep_the_400_for_a_capability_without_its_own_refusal(self) -> None:
        with self.assertRaises(serializers.ValidationError):
            Capabilities.for_user(make_user(email='other@x.io')).require(
                'can_manage_billing', organization=self.workspace,
            )

    def test_should_raise_the_refusal_from_a_permission_instead_of_a_403(self) -> None:
        expire_workspace(self.workspace)
        workspace = self.workspace

        class _NeedsStanding(HasCapability):
            capability_slug = 'plan.can_create'

            def get_scope(self, request, view, obj):
                return {'organization': workspace}

        with self.assertRaises(WorkspaceExpired):
            _NeedsStanding().has_permission(SimpleNamespace(user=self.user), view=None)

    @override_settings(BILLING_ENABLED=False)
    def test_should_allow_everything_with_billing_off(self) -> None:
        expire_workspace(self.workspace)

        self.assertTrue(self.caps.allows('plan.can_create', organization=self.workspace))

    @override_settings(BILLING_MODE='credit')
    def test_should_allow_everything_in_credit_mode(self) -> None:
        expire_workspace(self.workspace)

        self.assertTrue(self.caps.allows('plan.can_create', organization=self.workspace))
