"""The setup wizard's endpoints: open only on a self-hosted instance that is
not set up, only with the setup code; each step saves as it goes; Finish
makes the first workspace and closes them."""

from __future__ import annotations

from unittest import mock

from django.test import TestCase, override_settings
from django.urls import reverse
from rest_framework.test import APIClient

from apps.billing.__tests__.factories import make_user
from apps.organizations.models import Organization

from apps.instance.models import InstanceSettings
from apps.instance.services.checks import CheckGroup, CheckKind, InstanceChecks
from apps.instance.services.checks.check_finding import CheckFinding
from apps.instance.services.checks.instance_check import InstanceCheck
from apps.instance.services.setup import SetupStep
from apps.instance.services.setup.step_settings import REQUIRED_STEPS
from apps.instance.services.setup_code import SetupCode


class PassingCheck(InstanceCheck):
    key = 'passing'
    title = 'Passing'
    group = CheckGroup.SERVER
    kind = CheckKind.REQUIRED

    def run(self, context):
        return CheckFinding.passed('Fine.')


class FailingCheck(PassingCheck):
    key = 'failing'
    title = 'Failing'

    def run(self, context):
        return CheckFinding.failed('Broken.', 'Mend it.')


@override_settings(BILLING_MODE='usage', INSTANCE_APPS='team')
class SetupEndpointTests(TestCase):
    def setUp(self) -> None:
        self.client = APIClient(HTTP_X_SETUP_CODE=SetupCode.issue())
        checks = mock.patch.object(InstanceChecks, 'CHECKS', (PassingCheck,))
        checks.start()
        self.addCleanup(checks.stop)

    def test_should_refuse_a_wrong_code(self) -> None:
        response = APIClient(HTTP_X_SETUP_CODE='WRONG').get(reverse('instance-setup'))
        self.assertEqual(response.status_code, 403)

    @override_settings(BILLING_MODE='plan')
    def test_should_not_exist_on_our_own_deployments(self) -> None:
        self.assertEqual(self.client.get(reverse('instance-setup')).status_code, 404)

    def test_should_say_setup_is_needed(self) -> None:
        self.assertTrue(APIClient().get(reverse('instance')).json()['needs_setup'])

    def test_should_mark_the_system_check_done_when_nothing_required_fails(self) -> None:
        response = self.client.get(reverse('instance-setup-checks'))
        self.assertEqual(response.json()[0]['status'], 'passed')
        self.assertIn('checks', InstanceSettings.load().steps_done)

    def test_should_save_sign_in_without_firebase_values_when_it_uses_its_own_accounts(self) -> None:
        response = self.client.put(
            reverse('instance-setup-step', args=['sign_in']), {'values': {'SIGN_IN_METHOD': 'password'}}, format='json',
        )
        self.assertEqual(response.status_code, 200)
        self.assertIn(SetupStep.SIGN_IN.value, InstanceSettings.load().steps_done)

    def test_should_need_the_firebase_values_when_it_signs_in_with_firebase(self) -> None:
        response = self.client.put(
            reverse('instance-setup-step', args=['sign_in']), {'values': {'SIGN_IN_METHOD': 'firebase'}}, format='json',
        )
        self.assertEqual(response.status_code, 400)
        self.assertIn('FIREBASE_PROJECT_ID', response.json())

    def test_should_need_a_way_to_sign_in_picked(self) -> None:
        response = self.client.put(
            reverse('instance-setup-step', args=['sign_in']), {'values': {'SIGN_IN_METHOD': 'magic'}}, format='json',
        )
        self.assertEqual(response.status_code, 400)
        self.assertIn('SIGN_IN_METHOD', response.json())

    def test_should_save_a_step_and_never_send_back_its_secret(self) -> None:
        response = self.client.put(
            reverse('instance-setup-step', args=['ai']), {'values': {'DEEPSEEK_API_KEY': 'sk-saved'}}, format='json',
        )
        self.assertEqual(response.status_code, 200)
        deepseek = next(row for row in response.json() if row['name'] == 'DEEPSEEK_API_KEY')
        self.assertEqual((deepseek['is_set'], deepseek['value'], deepseek['source']), (True, '', 'saved'))
        self.assertNotIn('sk-saved', str(response.json()))
        self.assertIn('ai', InstanceSettings.load().steps_done)

    @override_settings(DEEPSEEK_API_KEY='')
    def test_should_refuse_a_step_missing_what_it_needs(self) -> None:
        response = self.client.put(reverse('instance-setup-step', args=['ai']), {'values': {}}, format='json')
        self.assertEqual(response.status_code, 400)
        self.assertIn('DEEPSEEK_API_KEY', response.json())

    @override_settings(DEEPSEEK_API_KEY='sk-env', SERVER_SET_NAMES=frozenset({'DEEPSEEK_API_KEY'}))
    def test_should_refuse_to_change_a_value_the_server_set(self) -> None:
        response = self.client.put(
            reverse('instance-setup-step', args=['ai']), {'values': {'DEEPSEEK_API_KEY': 'sk-other'}}, format='json',
        )
        self.assertEqual(response.status_code, 400)
        self.assertIn('server', response.json()['DEEPSEEK_API_KEY'])

    def test_should_refuse_finish_before_every_required_step(self) -> None:
        response = self.client.post(reverse('instance-setup-finish'))
        self.assertEqual(response.status_code, 400)
        self.assertIn('steps', response.json())

    def test_should_refuse_finish_while_a_required_check_fails(self) -> None:
        self._complete_every_step()
        with mock.patch.object(InstanceChecks, 'CHECKS', (FailingCheck,)):
            response = self.client.post(reverse('instance-setup-finish'))
        self.assertEqual(response.status_code, 400)
        self.assertIn('Failing', response.json()['checks'])

    def test_should_finish_with_the_owners_workspace_and_close(self) -> None:
        owner = self._complete_every_step()
        response = self.client.post(reverse('instance-setup-finish'))
        self.assertEqual(response.status_code, 200)
        workspace = Organization.objects.get(pk=response.json()['workspace_id'])
        self.assertEqual((workspace.name, workspace.kind, workspace.created_by), ('Acme', 'team', owner))
        self.assertEqual(self.client.get(reverse('instance-setup')).status_code, 404)
        self.assertFalse(APIClient().get(reverse('instance')).json()['needs_setup'])

    def _complete_every_step(self):
        owner = make_user('owner@acme.dev', 'Ada')
        row = InstanceSettings.load()
        row.owner = owner
        row.workspace_name = 'Acme'
        row.steps_done = [step.value for step in REQUIRED_STEPS]
        row.save()
        return owner


@override_settings(BILLING_MODE='usage')
class SetupOwnerTests(TestCase):
    def setUp(self) -> None:
        self.client = APIClient(HTTP_X_SETUP_CODE=SetupCode.issue())

    @override_settings(SIGN_IN_METHOD='firebase')
    def test_should_make_the_owner_in_firebase_and_on_the_instance(self) -> None:
        with mock.patch(
            'apps.users.services.firebase_service.FirebaseAuthService.put_password_user', return_value='uid-1',
        ) as put:
            response = self.client.post(
                reverse('instance-setup-owner'),
                {'name': 'Ada Lovelace', 'email': 'Ada@Acme.dev', 'password': 'long enough'}, format='json',
            )
        self.assertEqual(response.status_code, 200)
        put.assert_called_once_with(email='ada@acme.dev', password='long enough', display_name='Ada Lovelace')
        row = InstanceSettings.load()
        self.assertEqual((row.owner.email, row.owner.firebase_uid), ('ada@acme.dev', 'uid-1'))
        self.assertIn(SetupStep.OWNER.value, row.steps_done)

    @override_settings(SIGN_IN_METHOD='password')
    def test_should_make_the_owner_an_account_on_the_instance_without_firebase(self) -> None:
        with mock.patch('apps.users.services.firebase_service.FirebaseAuthService.put_password_user') as put:
            response = self.client.post(
                reverse('instance-setup-owner'),
                {'name': 'Ada Lovelace', 'email': 'Ada@Acme.dev', 'password': 'a long Pass-word'}, format='json',
            )
        self.assertEqual(response.status_code, 200)
        put.assert_not_called()
        owner = InstanceSettings.load().owner
        self.assertEqual((owner.email, owner.first_name, owner.last_name), ('ada@acme.dev', 'Ada', 'Lovelace'))
        self.assertTrue(owner.check_password('a long Pass-word'))

    @override_settings(SIGN_IN_METHOD='password')
    def test_should_refuse_a_common_password_for_an_owner_without_firebase(self) -> None:
        response = self.client.post(
            reverse('instance-setup-owner'),
            {'name': 'Ada', 'email': 'ada@acme.dev', 'password': 'password123'}, format='json',
        )
        self.assertEqual(response.status_code, 400)
        self.assertIn('password', response.json())

    def test_should_refuse_a_short_password(self) -> None:
        response = self.client.post(
            reverse('instance-setup-owner'), {'name': 'Ada', 'email': 'ada@acme.dev', 'password': 'short'},
            format='json',
        )
        self.assertEqual(response.status_code, 400)
        self.assertIn('password', response.json())
