"""A project's own environment variables: kept sealed, checked, applied."""

from __future__ import annotations

from unittest import mock

from django.test import TestCase, override_settings
from rest_framework.test import APITestCase

from apps.sprints.services.__tests__._factories import seed_user

from apps.previews.enums import PreviewState, ReleaseState
from apps.previews.models import PreviewEnvironment, PreviewRelease, PreviewVariable
from apps.previews.services import PreviewVariableInvalid, PreviewVariables
from apps.previews.services.recipes import PlanContext, ScaffoldRecipe
from apps.previews.__tests__._factories import PREVIEW_SETTINGS, PreviewedStarters, seed_starter_project


@override_settings(**PREVIEW_SETTINGS)
class VariableRulesTests(PreviewedStarters, TestCase):
    def setUp(self) -> None:
        self.project = seed_starter_project()

    def create(self, **fields):
        return PreviewVariables().create(self.project, **{'target': 'backend', 'value': 'x', 'is_secret': False, **fields})

    def test_should_keep_the_value_sealed(self) -> None:
        variable = self.create(key='STRIPE_KEY', value='sk_test_1', is_secret=True)

        stored = PreviewVariable.objects.get(pk=variable.pk)
        self.assertNotIn('sk_test_1', stored.sealed_value)
        self.assertEqual(stored.value, 'sk_test_1')

    def test_should_refuse_a_name_that_is_not_one(self) -> None:
        with self.assertRaises(PreviewVariableInvalid):
            self.create(key='stripe-key')

    def test_should_refuse_a_name_the_preview_sets_itself(self) -> None:
        with self.assertRaisesMessage(PreviewVariableInvalid, 'The preview sets this one itself'):
            self.create(key='DATABASE_URL')

    def test_should_need_vite_on_a_frontend_name(self) -> None:
        with self.assertRaisesMessage(PreviewVariableInvalid, 'must start with VITE_'):
            self.create(target='frontend', key='API_KEY')

    def test_should_refuse_a_sensitive_frontend_variable(self) -> None:
        with self.assertRaisesMessage(PreviewVariableInvalid, 'cannot be sensitive'):
            self.create(target='frontend', key='VITE_MAPS_KEY', is_secret=True)

    def test_should_refuse_the_same_name_twice(self) -> None:
        self.create(key='STRIPE_KEY')

        with self.assertRaisesMessage(PreviewVariableInvalid, 'already exists'):
            self.create(key='STRIPE_KEY')

    def test_should_read_the_ways_a_dotenv_file_writes_values(self) -> None:
        PreviewVariables().import_text(self.project, target='backend', text='\n'.join([
            '# a comment', 'export STRIPE_KEY=sk_test_1', 'GREETING="Hello, world"', "QUOTED='kept # as is'", '',
        ]))

        values = {one.key: one.value for one in PreviewVariable.objects.all()}
        self.assertEqual(values, {'STRIPE_KEY': 'sk_test_1', 'GREETING': 'Hello, world', 'QUOTED': 'kept # as is'})

    def test_should_not_reveal_a_sensitive_value_by_making_it_plain(self) -> None:
        variable = self.create(key='STRIPE_KEY', value='sk_1', is_secret=True)

        with self.assertRaisesMessage(PreviewVariableInvalid, 'Enter the value again'):
            PreviewVariables().update(self.project, str(variable.pk), is_secret=False)

    def test_should_import_add_update_and_skip(self) -> None:
        self.create(key='STRIPE_KEY', value='old')

        result = PreviewVariables().import_text(
            self.project, target='backend', text='STRIPE_KEY=new\nSENTRY_DSN=https://x\nDATABASE_URL=nope\n',
        )

        self.assertEqual((result.created, result.updated), (1, 1))
        self.assertEqual(len(result.skipped), 1)
        self.assertTrue(result.skipped[0].startswith('DATABASE_URL'))
        self.assertEqual(PreviewVariable.objects.get(key='STRIPE_KEY').value, 'new')


@override_settings(**PREVIEW_SETTINGS)
class RedeployNoticeTests(PreviewedStarters, TestCase):
    def setUp(self) -> None:
        self.project = seed_starter_project()
        environment = PreviewEnvironment.objects.create(project=self.project, slug='shop', state=PreviewState.LIVE)
        live = PreviewRelease.objects.create(
            environment=environment, commit_sha='a' * 40, trigger='manual', state=ReleaseState.LIVE,
            variables_digest=PreviewVariables().for_release(self.project).digest,
        )
        environment.live_release = live
        environment.save()

    def test_should_not_ask_for_a_redeploy_when_nothing_changed(self) -> None:
        self.assertFalse(PreviewVariables().list(self.project).needs_redeploy)

    def test_should_ask_for_one_after_a_change(self) -> None:
        PreviewVariables().create(self.project, target='backend', key='STRIPE_KEY', value='x', is_secret=False)

        self.assertTrue(PreviewVariables().list(self.project).needs_redeploy)


@override_settings(**PREVIEW_SETTINGS)
class RecipeVariablesTests(PreviewedStarters, TestCase):
    def setUp(self) -> None:
        self.recipe = ScaffoldRecipe.for_project(seed_starter_project())
        address = {'host': 'pv-x-db', 'port': 5432}
        self.plan = self.recipe.plan(PlanContext(
            hostname='shop.preview.test', origin='https://shop.preview.test',
            addons={'postgres': address, 'redis': address}, secrets={'postgres': 'pg', 'app': 'app'},
            variables={
                'backend': {'STRIPE_KEY': 'sk_live_1', 'FEATURE_FLAG': 'on', 'DATABASE_URL': 'mine'},
                'frontend': {'VITE_MAPS_KEY': 'maps'},
            },
            secret_keys=frozenset({'STRIPE_KEY'}),
        ))
        self.api = next(service for service in self.plan.services if service.name == 'api')

    def test_should_run_the_backend_with_its_variables(self) -> None:
        self.assertEqual(self.api.env['STRIPE_KEY'], 'sk_live_1')
        self.assertEqual(self.api.env['FEATURE_FLAG'], 'on')

    def test_should_never_let_a_variable_replace_one_the_preview_sets(self) -> None:
        self.assertNotEqual(self.api.env['DATABASE_URL'], 'mine')

    def test_should_build_with_a_stand_in_for_a_sensitive_value(self) -> None:
        self.assertNotIn('sk_live_1', self.plan.build_args.values())
        self.assertEqual(self.plan.build_args['FEATURE_FLAG'], 'on')

    def test_should_bake_frontend_variables_into_the_build(self) -> None:
        self.assertEqual(self.plan.build_args['VITE_MAPS_KEY'], 'maps')
        self.assertIn('ARG VITE_MAPS_KEY', self.plan.files[self.plan.dockerfile])

    def test_should_name_what_it_manages(self) -> None:
        managed = self.recipe.managed_keys()

        self.assertIn('DATABASE_URL', managed['backend'])
        self.assertEqual(managed['frontend'], frozenset({'VITE_API_URL'}))


@override_settings(**PREVIEW_SETTINGS)
class ManagedValuesTests(PreviewedStarters, TestCase):
    def setUp(self) -> None:
        self.project = seed_starter_project()

    def described(self) -> dict[str, object]:
        from apps.previews.services import ManagedVariables

        return {one.key: one for one in ManagedVariables().described(self.project)}

    def test_should_name_them_without_values_before_the_first_deploy(self) -> None:
        described = self.described()

        self.assertIsNone(described['DJANGO_ENV'].value)
        self.assertFalse(described['DJANGO_ENV'].is_secret)

    def test_should_show_plain_values_and_hide_the_secret_ones(self) -> None:
        PreviewEnvironment.objects.create(
            project=self.project, slug='shop', state=PreviewState.LIVE,
            addons={'postgres': {'host': 'pv-x-postgres', 'port': 5432}, 'redis': {'host': 'pv-x-redis', 'port': 6379}},
        )

        described = self.described()

        self.assertEqual(described['DJANGO_ENV'].value, 'production')
        self.assertEqual(described['DB_HOST'].value, 'pv-x-postgres')
        self.assertEqual(described['FRONTEND_URL'].value, 'https://shop.preview.test')
        self.assertEqual(described['VITE_API_URL'].value, 'https://shop.preview.test')
        for secret in ('DB_PASSWORD', 'DATABASE_URL', 'DJANGO_SECRET_KEY'):
            self.assertTrue(described[secret].is_secret, secret)
            self.assertIsNone(described[secret].value, secret)


@override_settings(**PREVIEW_SETTINGS)
class VariablesApiTests(PreviewedStarters, APITestCase):
    def setUp(self) -> None:
        self.project = seed_starter_project()
        self.client.force_authenticate(self.project.user)
        self.url = f'/api/previews/{self.project.pk}/variables/'

    def test_should_never_send_a_sensitive_value_back(self) -> None:
        self.client.post(self.url, {'target': 'backend', 'key': 'STRIPE_KEY', 'value': 'sk_1', 'is_secret': True}, format='json')
        self.client.post(self.url, {'target': 'backend', 'key': 'FEATURE_FLAG', 'value': 'on'}, format='json')

        answer = self.client.get(self.url)

        values = {one['key']: one['value'] for one in answer.data['variables']}
        self.assertEqual(values, {'FEATURE_FLAG': 'on', 'STRIPE_KEY': None})
        self.assertIn('DATABASE_URL', [one['key'] for one in answer.data['managed'] if one['target'] == 'backend'])

    def test_should_say_which_field_is_wrong(self) -> None:
        answer = self.client.post(self.url, {'target': 'frontend', 'key': 'API_KEY', 'value': 'x'}, format='json')

        self.assertEqual(answer.status_code, 400)
        self.assertEqual(answer.data['key'], ['Frontend variables must start with VITE_ to reach the browser.'])

    def test_should_keep_a_sensitive_value_when_it_is_left_out(self) -> None:
        created = self.client.post(self.url, {'target': 'backend', 'key': 'STRIPE_KEY', 'value': 'sk_1', 'is_secret': True}, format='json')

        answer = self.client.patch(f'{self.url}{created.data["id"]}/', {'is_secret': False}, format='json')

        self.assertEqual(answer.status_code, 400)
        self.assertEqual(PreviewVariable.objects.get().value, 'sk_1')
        self.assertTrue(PreviewVariable.objects.get().is_secret)

    def test_should_import_from_dotenv_text(self) -> None:
        answer = self.client.post(f'{self.url}import/', {'target': 'backend', 'text': 'A_KEY=1\nB_KEY=2'}, format='json')

        self.assertEqual((answer.data['created'], answer.data['updated']), (2, 0))

    def test_should_remove_one(self) -> None:
        created = self.client.post(self.url, {'target': 'backend', 'key': 'A_KEY', 'value': '1'}, format='json')

        self.assertEqual(self.client.delete(f'{self.url}{created.data["id"]}/').status_code, 204)
        self.assertFalse(PreviewVariable.objects.exists())

    def test_should_refuse_a_teammate_who_does_not_manage_the_project(self) -> None:
        with mock.patch('apps.projects.access.ProjectAccess.require_project', return_value=self.project):
            self.client.force_authenticate(seed_user('teammate@example.com'))
            answer = self.client.get(self.url)

        self.assertEqual(answer.status_code, 403)
