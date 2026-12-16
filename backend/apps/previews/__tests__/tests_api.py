"""The preview card's endpoints."""

from __future__ import annotations

from unittest import mock

from django.test import override_settings
from rest_framework.test import APITestCase

from apps.sprints.services.__tests__._factories import seed_user

from apps.previews.enums import PreviewState, ReleaseState
from apps.previews.models import PreviewEnvironment, PreviewRelease
from apps.previews.services import SourceCommit
from apps.previews.__tests__._factories import PREVIEW_SETTINGS, PreviewedStarters, seed_starter_project


@override_settings(**PREVIEW_SETTINGS)
class PreviewApiTests(PreviewedStarters, APITestCase):
    def setUp(self) -> None:
        self.project = seed_starter_project()
        self.client.force_authenticate(self.project.user)

    def url(self, suffix: str = '') -> str:
        return f'/api/previews/{self.project.pk}/{suffix}'

    def test_should_offer_a_preview_to_a_blueprint_project_without_one(self) -> None:
        answer = self.client.get(self.url())

        self.assertEqual(answer.status_code, 200)
        self.assertEqual((answer.data['available'], answer.data['state']), (True, PreviewState.IDLE))

    @override_settings(BILLING_ENABLED=True, BILLING_MODE='plan')
    def test_should_tell_the_workspaces_owner_which_plan_block_it_is(self) -> None:
        from apps.billing.__tests__.factories import expire_workspace

        expire_workspace(self.project.organization)

        answer = self.client.get(self.url())

        self.assertEqual((answer.data['blocked_by'], answer.data['plan_block']), ('plan', 'trial_ended'))

    @override_settings(BILLING_ENABLED=True, BILLING_MODE='plan')
    def test_should_tell_a_teammate_without_billing_only_to_ask_their_administrator(self) -> None:
        from apps.billing.__tests__.factories import expire_workspace

        expire_workspace(self.project.organization)
        with mock.patch('apps.projects.access.ProjectAccess.require_project', return_value=self.project):
            self.client.force_authenticate(seed_user('teammate@example.com'))
            shown = self.client.get(self.url())
            deploy = self.client.post(self.url('deploy/'))

        self.assertEqual((shown.data['blocked_by'], shown.data['plan_block']), ('plan', 'restricted'))
        self.assertEqual((deploy.status_code, deploy.data['code']), (402, 'restricted'))
        self.assertIn('Ask your workspace administrator', deploy.data['detail'])

    def test_should_not_show_another_persons_project(self) -> None:
        self.client.force_authenticate(seed_user('stranger@example.com'))

        self.assertEqual(self.client.get(self.url()).status_code, 404)

    def test_should_queue_a_deploy(self) -> None:
        with mock.patch('apps.previews.services.releases.preview_deploys.PreviewSource.head', return_value=SourceCommit(sha='a' * 40, branch='main', message='Add the booking form\n\nDetails', author='builder')):
            with mock.patch('apps.previews.tasks.start_release.delay'):
                answer = self.client.post(self.url('deploy/'))

        self.assertEqual(answer.status_code, 202)
        self.assertEqual(answer.data['latest_release']['commit_sha'], 'a' * 40)

    @override_settings(PREVIEWS_ENABLED=False)
    def test_should_say_why_it_cannot_deploy(self) -> None:
        answer = self.client.post(self.url('deploy/'))

        self.assertEqual(answer.status_code, 409)
        self.assertEqual(answer.data['detail'], 'Previews are not available yet.')



@override_settings(**PREVIEW_SETTINGS)
class PreviewManagementApiTests(PreviewedStarters, APITestCase):
    def setUp(self) -> None:
        self.project = seed_starter_project()
        self.environment = PreviewEnvironment.objects.create(
            project=self.project, slug='shop', state=PreviewState.LIVE,
        )
        self.client.force_authenticate(self.project.user)

    def url(self, suffix: str = '') -> str:
        return f'/api/previews/{self.project.pk}/{suffix}'

    def test_should_tell_the_owner_they_can_manage_it(self) -> None:
        answer = self.client.get(self.url())

        self.assertTrue(answer.data['can_manage'])
        self.assertEqual(answer.data['hostname'], 'shop.preview.test')

    def test_should_turn_deploy_on_push_off(self) -> None:
        answer = self.client.patch(self.url(), {'auto_deploy': False}, format='json')

        self.assertEqual(answer.status_code, 200)
        self.assertFalse(answer.data['auto_deploy'])
        self.environment.refresh_from_db()
        self.assertFalse(self.environment.auto_deploy)

    def test_should_list_releases_newest_first(self) -> None:
        for sha in ('a' * 40, 'b' * 40):
            PreviewRelease.objects.create(
                environment=self.environment, commit_sha=sha, trigger='manual', state=ReleaseState.LIVE,
            )

        answer = self.client.get(self.url('releases/'))

        self.assertEqual([one['commit_sha'][0] for one in answer.data], ['b', 'a'])

    def test_should_put_a_live_preview_to_sleep(self) -> None:
        with mock.patch('apps.previews.services.environments.preview_lifecycle.PreviewHostClient') as host:
            answer = self.client.post(self.url('sleep/'))

        self.assertEqual(answer.data['state'], PreviewState.SLEEPING)
        host.return_value.sleep.assert_called_once_with(self.environment.ref)

    def test_should_not_sleep_while_a_deploy_is_running(self) -> None:
        PreviewRelease.objects.create(
            environment=self.environment, commit_sha='d' * 40, trigger='push', state=ReleaseState.STARTING,
        )

        with mock.patch('apps.previews.services.environments.preview_lifecycle.PreviewHostClient') as host:
            answer = self.client.post(self.url('sleep/'))

        self.assertEqual(answer.status_code, 409)
        self.assertEqual(answer.data['detail'], 'A deploy is running. Put the preview to sleep once it finishes.')
        host.return_value.sleep.assert_not_called()

    def test_should_show_a_preview_a_visit_woke_as_live(self) -> None:
        self.environment.mark_asleep()

        with mock.patch('apps.previews.services.environments.preview_lifecycle.PreviewHostClient') as host:
            host.return_value.services.return_value = [{'role': 'app', 'state': 'running'}]
            answer = self.client.get(self.url())

        self.assertEqual(answer.data['state'], PreviewState.LIVE)

    def test_should_keep_a_preview_asleep_while_its_app_is_stopped(self) -> None:
        self.environment.mark_asleep()

        with mock.patch('apps.previews.services.environments.preview_lifecycle.PreviewHostClient') as host:
            host.return_value.services.return_value = [{'role': 'app', 'state': 'exited'}, {'role': 'addon', 'state': 'running'}]
            answer = self.client.get(self.url())

        self.assertEqual(answer.data['state'], PreviewState.SLEEPING)

    def test_should_take_the_preview_down_and_off_the_host(self) -> None:
        with mock.patch('apps.previews.tasks.remove_environment.delay') as remove:
            with self.captureOnCommitCallbacks(execute=True):
                answer = self.client.delete(self.url())

        self.assertEqual(answer.status_code, 204)
        self.assertFalse(PreviewEnvironment.objects.exists())
        remove.assert_called_once_with(self.environment.ref)

    def test_should_refuse_a_teammate_who_does_not_manage_it(self) -> None:
        teammate = seed_user('teammate@example.com')
        with mock.patch('apps.projects.access.ProjectAccess.require_project', return_value=self.project):
            self.client.force_authenticate(teammate)
            answer = self.client.delete(self.url())

        self.assertEqual(answer.status_code, 403)
        self.assertTrue(PreviewEnvironment.objects.exists())


@override_settings(**PREVIEW_SETTINGS)
class PreviewReleaseApiTests(PreviewedStarters, APITestCase):
    def setUp(self) -> None:
        self.project = seed_starter_project()
        environment = PreviewEnvironment.objects.create(project=self.project, slug='shop', state=PreviewState.LIVE)
        self.release = PreviewRelease.objects.create(
            environment=environment, commit_sha='c' * 40, trigger='manual', state=ReleaseState.FAILED,
            build_log='Step 1/9\nnpm ERR! missing script\n',
        )
        self.client.force_authenticate(self.project.user)

    def test_should_show_one_release_with_its_build_log(self) -> None:
        answer = self.client.get(f'/api/previews/{self.project.pk}/releases/{self.release.pk}/')

        self.assertEqual(answer.status_code, 200)
        self.assertIn('npm ERR!', answer.data['build_log'])

    def test_should_not_carry_build_logs_in_the_list(self) -> None:
        answer = self.client.get(f'/api/previews/{self.project.pk}/releases/')

        self.assertNotIn('build_log', answer.data[0])

    def test_should_redeploy_an_earlier_release(self) -> None:
        with mock.patch('apps.previews.tasks.start_release.delay'):
            answer = self.client.post(
                f'/api/previews/{self.project.pk}/deploy/', {'release': str(self.release.pk)}, format='json',
            )

        self.assertEqual(answer.status_code, 202)
        self.assertEqual(PreviewRelease.objects.filter(commit_sha='c' * 40).count(), 2)

    def test_should_split_runtime_logs_into_time_and_text(self) -> None:
        PreviewEnvironment.objects.filter(project=self.project).update(live_release=self.release)
        output = '2026-10-02T10:58:01.123Z Listening at: http://0.0.0.0:8000\nno stamp here\n'
        with mock.patch('apps.previews.services.environments.preview_logs.PreviewHostClient') as host:
            host.return_value.logs.return_value = output
            answer = self.client.get(f'/api/previews/{self.project.pk}/logs/?service=api&tail=500')

        self.assertEqual(answer.data['lines'][0], {'at': '2026-10-02T10:58:01.123Z', 'text': 'Listening at: http://0.0.0.0:8000'})
        self.assertEqual(answer.data['lines'][1], {'at': '', 'text': 'no stamp here'})
        host.return_value.logs.assert_called_once_with(self.release.environment.ref, service='api', tail=500)


@override_settings(**PREVIEW_SETTINGS)
class PreviewServicesApiTests(PreviewedStarters, APITestCase):
    def setUp(self) -> None:
        self.project = seed_starter_project()
        self.environment = PreviewEnvironment.objects.create(project=self.project, slug='shop', state=PreviewState.LIVE)
        self.client.force_authenticate(self.project.user)

    def test_should_name_each_service_for_people(self) -> None:
        reported = [
            {'name': 'api', 'label': 'Backend', 'kind': 'api', 'role': 'app', 'image': 'bsx-preview/x:api', 'state': 'running', 'health': 'healthy',
             'started_at': '2026-10-02T10:00:01Z', 'restarts': 0, 'cpus': 0.5, 'memory_mb': 512,
             'address': 'pv-x-api:8000', 'paths': ['/api', '/admin'], 'env': ['DATABASE_URL', 'DJANGO_ENV']},
            {'name': 'postgres', 'label': 'PostgreSQL', 'kind': 'database', 'role': 'addon', 'image': 'postgres:16-alpine', 'state': 'running', 'health': 'healthy',
             'started_at': '', 'restarts': 0, 'cpus': 0.25, 'memory_mb': 256, 'address': 'pv-x-postgres:5432',
             'paths': [], 'env': ['POSTGRES_DB']},
        ]
        with mock.patch('apps.previews.services.environments.preview_services.PreviewHostClient') as host:
            host.return_value.services.return_value = reported
            answer = self.client.get(f'/api/previews/{self.project.pk}/services/')

        self.assertEqual(answer.status_code, 200)
        self.assertEqual([(one['label'], one['kind']) for one in answer.data], [('Backend', 'api'), ('PostgreSQL', 'database')])
        self.assertEqual(answer.data[0]['paths'], ['/api', '/admin'])
        host.return_value.services.assert_called_once_with(self.environment.ref)

    def test_should_say_nothing_runs_before_a_deploy(self) -> None:
        PreviewEnvironment.objects.filter(pk=self.environment.pk).update(state=PreviewState.IDLE)

        answer = self.client.get(f'/api/previews/{self.project.pk}/services/')

        self.assertEqual(answer.status_code, 404)
