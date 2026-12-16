"""Who may have a preview, what it is called, and its secrets."""

from __future__ import annotations

from django.test import TestCase, override_settings

from apps.projects.models import ProjectStatus

from apps.previews.models import PreviewEnvironment
from apps.previews.services import PreviewEligibility, PreviewHostname, PreviewSecrets
from apps.previews.__tests__._factories import PREVIEW_SETTINGS, PreviewedStarters, config, seed_starter_project


@override_settings(**PREVIEW_SETTINGS)
class EligibilityTests(PreviewedStarters, TestCase):
    def test_should_allow_a_blueprint_project_with_its_scaffold_written(self) -> None:
        self.assertTrue(PreviewEligibility().allows(seed_starter_project()))

    def test_should_refuse_when_previews_are_off(self) -> None:
        reason = PreviewEligibility(config(enabled=False)).reason(seed_starter_project())

        self.assertEqual(reason, 'Previews are not available yet.')

    def test_should_refuse_without_a_host_configured(self) -> None:
        self.assertFalse(PreviewEligibility(config(host_url='')).allows(seed_starter_project()))

    def test_should_refuse_an_archived_project(self) -> None:
        project = seed_starter_project()
        project.status = ProjectStatus.ARCHIVED

        self.assertFalse(PreviewEligibility().allows(project))

    def test_should_refuse_a_project_whose_scaffold_is_not_written(self) -> None:
        self.assertFalse(PreviewEligibility().allows(seed_starter_project(scaffold_state='pending')))


@override_settings(**PREVIEW_SETTINGS)
class HostnameTests(PreviewedStarters, TestCase):
    def test_should_name_it_after_the_project_and_its_id(self) -> None:
        project = seed_starter_project()

        self.assertEqual(PreviewHostname().slug_for(project), f'corner-shop-storefront-{project.id.hex[:6]}')

    def test_should_lengthen_the_suffix_when_the_short_one_is_taken(self) -> None:
        project = seed_starter_project()
        PreviewEnvironment.objects.create(project=project, slug=f'corner-shop-storefront-{project.id.hex[:6]}')

        self.assertEqual(PreviewHostname().slug_for(project), f'corner-shop-storefront-{project.id.hex[:10]}')

    def test_should_answer_under_the_preview_domain(self) -> None:
        environment = PreviewEnvironment(slug='shop-1a2b3c')

        self.assertEqual(environment.url, 'https://shop-1a2b3c.preview.test')


class SecretsTests(TestCase):
    def setUp(self) -> None:
        project = seed_starter_project()
        self.environment = PreviewEnvironment.objects.create(project=project, slug='shop')

    def test_should_derive_the_same_secret_every_time(self) -> None:
        secrets = PreviewSecrets(config())

        self.assertEqual(
            secrets.for_purpose(self.environment, 'postgres'),
            PreviewSecrets(config()).for_purpose(self.environment, 'postgres'),
        )

    def test_should_derive_a_different_secret_per_purpose_and_seed(self) -> None:
        secrets = PreviewSecrets(config())

        self.assertNotEqual(secrets.for_purpose(self.environment, 'postgres'), secrets.for_purpose(self.environment, 'app'))
        self.assertNotEqual(
            secrets.for_purpose(self.environment, 'app'),
            PreviewSecrets(config(secret_seed='other')).for_purpose(self.environment, 'app'),
        )
