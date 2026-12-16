"""What the starter code recipe asks the preview host to build and run."""

from __future__ import annotations

import json
from unittest import mock

from django.test import TestCase, override_settings

from apps.previews.services.recipes import PlanContext, ScaffoldRecipe
from apps.scaffolds.models import ProjectScaffold
from apps.previews.__tests__._factories import PREVIEW_SETTINGS, PreviewedStarters, seed_starter_project

CONTEXT = PlanContext(
    hostname='shop-1a2b3c.preview.test',
    origin='https://shop-1a2b3c.preview.test',
    addons={'postgres': {'host': 'pv-x-postgres', 'port': 5432}, 'redis': {'host': 'pv-x-redis', 'port': 6379}},
    secrets={'postgres': 'pg-secret', 'app': 'app-secret'},
)


@override_settings(**PREVIEW_SETTINGS)
class FullstackDjangoTests(PreviewedStarters, TestCase):
    def setUp(self) -> None:
        self.plan = ScaffoldRecipe.for_project(seed_starter_project()).plan(CONTEXT)

    def test_should_build_the_api_before_the_web(self) -> None:
        self.assertEqual(self.plan.targets, ('api', 'web'))

    def test_should_send_the_api_paths_to_the_api_and_the_rest_to_the_web(self) -> None:
        paths = {service.name: service.paths for service in self.plan.services}

        self.assertEqual(paths, {'api': ('/api', '/admin'), 'web': ('/',)})

    def test_should_point_the_frontend_at_its_own_origin(self) -> None:
        self.assertEqual(self.plan.build_args['VITE_API_URL'], 'https://shop-1a2b3c.preview.test')

    def test_should_give_the_backend_its_public_address_at_build_and_run_time(self) -> None:
        env = next(service for service in self.plan.services if service.name == 'api').env

        self.assertEqual(self.plan.build_args['FRONTEND_URL'], 'https://shop-1a2b3c.preview.test')
        self.assertEqual(env['FRONTEND_URL'], 'https://shop-1a2b3c.preview.test')
        self.assertIn('ARG FRONTEND_URL', self.plan.files[self.plan.dockerfile])

    def test_should_generate_the_typed_client_from_the_backend_schema(self) -> None:
        dockerfile = self.plan.files[self.plan.dockerfile]

        self.assertIn('COPY backend/requirements.txt', dockerfile)
        self.assertIn('spectacular --file /schema/_schema.yml', dockerfile)
        self.assertIn('npx openapi-ts --input _schema.yml', dockerfile)

    def test_should_build_with_stand_ins_for_every_secret(self) -> None:
        args = self.plan.build_args

        self.assertEqual(args['DJANGO_ENV'], 'production')
        self.assertIn('DATABASE_URL', args)
        self.assertNotIn('pg-secret', ''.join(args.values()))
        self.assertNotIn('app-secret', ''.join(args.values()))
        self.assertIn('ARG DATABASE_URL', self.plan.files[self.plan.dockerfile])

    def test_should_serve_django_static_files_from_the_web(self) -> None:
        self.assertIn('COPY --from=api-base /app/staticfiles', self.plan.files[self.plan.dockerfile])

    def test_should_run_django_in_production_against_postgres(self) -> None:
        env = next(service for service in self.plan.services if service.name == 'api').env

        self.assertEqual(env['DJANGO_ENV'], 'production')
        self.assertEqual(env['DJANGO_ALLOWED_HOSTS'], 'shop-1a2b3c.preview.test')
        self.assertEqual(env['DB_HOST'], 'pv-x-postgres')
        self.assertEqual(env['DB_PASSWORD'], 'pg-secret')
        self.assertEqual(env['REDIS_URL'], 'redis://pv-x-redis:6379/0')

    def test_should_need_postgres_whatever_is_configured(self) -> None:
        recipe = ScaffoldRecipe.for_project(seed_starter_project(email='two@example.com'))

        self.assertEqual(recipe.required_addons, ('postgres',))


@override_settings(**PREVIEW_SETTINGS)
class ExpressTests(PreviewedStarters, TestCase):
    def setUp(self) -> None:
        project = seed_starter_project(framework='express')
        self.plan = ScaffoldRecipe.for_project(project).plan(CONTEXT)
        self.dockerfile = self.plan.files[self.plan.dockerfile]

    def test_should_switch_prisma_to_postgres_in_the_build_only(self) -> None:
        self.assertIn('provider = "postgresql"', self.dockerfile)
        self.assertNotIn('prisma/schema.prisma', self.plan.files)

    def test_should_export_the_json_schema(self) -> None:
        self.assertIn('npm run openapi -- /schema/_schema.json', self.dockerfile)

    def test_should_give_express_a_postgres_url(self) -> None:
        env = next(service for service in self.plan.services if service.name == 'api').env

        self.assertEqual(env['DATABASE_URL'], 'postgresql://app:pg-secret@pv-x-postgres:5432/app')
        self.assertEqual(env['JWT_SECRET'], 'app-secret')


@override_settings(**PREVIEW_SETTINGS)
class FastApiTests(PreviewedStarters, TestCase):
    def setUp(self) -> None:
        project = seed_starter_project(framework='fastapi')
        self.plan = ScaffoldRecipe.for_project(project).plan(CONTEXT)
        self.dockerfile = self.plan.files[self.plan.dockerfile]
        self.env = next(service for service in self.plan.services if service.name == 'api').env

    def test_should_add_the_postgres_driver_the_scaffold_leaves_out(self) -> None:
        self.assertIn('pip install -r requirements.txt "psycopg[binary]"', self.dockerfile)

    def test_should_export_the_schema_with_the_scaffolds_own_command(self) -> None:
        self.assertIn('python scripts.py export-openapi /schema/_schema.json', self.dockerfile)

    def test_should_migrate_then_serve_with_uvicorn(self) -> None:
        self.assertIn('python -m alembic upgrade head', self.dockerfile)
        self.assertIn('&& exec uvicorn app.main:app', self.dockerfile)

    def test_should_still_create_the_tables_of_a_project_from_before_migrations(self) -> None:
        self.assertIn('else python scripts.py init-db', self.dockerfile)

    def test_should_point_sqlalchemy_at_postgres_through_psycopg(self) -> None:
        self.assertEqual(self.env['DATABASE_URL'], 'postgresql+psycopg://app:pg-secret@pv-x-postgres:5432/app')
        self.assertEqual(self.env['SECRET_KEY'], 'app-secret')

    def test_should_allow_the_preview_origin_as_a_json_list(self) -> None:
        self.assertEqual(json.loads(self.env['CORS_ORIGINS']), [CONTEXT.origin])


@override_settings(**PREVIEW_SETTINGS)
class SpringTests(PreviewedStarters, TestCase):
    def setUp(self) -> None:
        project = seed_starter_project(framework='spring')
        self.plan = ScaffoldRecipe.for_project(project).plan(CONTEXT)
        self.dockerfile = self.plan.files[self.plan.dockerfile]
        self.env = next(service for service in self.plan.services if service.name == 'api').env

    def test_should_build_with_the_images_gradle_not_the_wrapper(self) -> None:
        self.assertIn('gradle bootJar --no-daemon', self.dockerfile)
        self.assertNotIn('./gradlew', self.dockerfile)

    def test_should_hand_the_build_proxy_to_gradle(self) -> None:
        self.assertIn('JAVA_TOOL_OPTIONS="-Dhttps.proxyHost=$host', self.dockerfile)

    def test_should_export_the_schema_with_the_scaffolds_own_task(self) -> None:
        self.assertIn('gradle exportOpenApi -Pout=/schema/_schema.json', self.dockerfile)

    def test_should_run_the_jar(self) -> None:
        self.assertIn('CMD ["java", "-jar", "/app/build/libs/app.jar"]', self.dockerfile)

    def test_should_give_spring_a_jdbc_url_with_its_credentials(self) -> None:
        self.assertEqual(
            self.env['DATABASE_URL'], 'jdbc:postgresql://pv-x-postgres:5432/app?user=app&password=pg-secret',
        )

    def test_should_set_the_secret_and_the_allowed_origin(self) -> None:
        self.assertEqual(self.env['SECRET_KEY'], 'app-secret')
        self.assertEqual(self.env['CORS_ORIGINS'], CONTEXT.origin)
        self.assertEqual(self.env['SERVER_PORT'], '8000')


@override_settings(**PREVIEW_SETTINGS)
class SingleHalfTests(PreviewedStarters, TestCase):
    def test_should_give_a_backend_the_whole_host(self) -> None:
        plan = ScaffoldRecipe.for_project(seed_starter_project(project_type='backend')).plan(CONTEXT)

        self.assertEqual(plan.targets, ('api',))
        self.assertEqual(plan.services[0].paths, ('/',))
        self.assertIn('COPY ./requirements.txt', plan.files[plan.dockerfile])

    def test_should_build_a_frontend_with_no_backend_or_database(self) -> None:
        recipe = ScaffoldRecipe.for_project(seed_starter_project(project_type='frontend', framework=''))
        plan = recipe.plan(CONTEXT)

        self.assertEqual(plan.targets, ('web',))
        self.assertEqual(plan.build_args, {})
        self.assertEqual(recipe.required_addons, ())
        self.assertNotIn('openapi-ts', plan.files[plan.dockerfile])


@override_settings(**PREVIEW_SETTINGS)
class LinkTests(PreviewedStarters, TestCase):
    def links(self, project_type: str, framework: str = 'django') -> list[tuple[str, str]]:
        recipe = ScaffoldRecipe.for_project(seed_starter_project(project_type=project_type, framework=framework))
        return [(link.label, link.url) for link in recipe.links('https://shop.preview.test')]

    def test_should_give_a_fullstack_preview_its_frontend_backend_and_docs(self) -> None:
        self.assertEqual(self.links('fullstack'), [
            ('Frontend', 'https://shop.preview.test/'),
            ('Backend', 'https://shop.preview.test/api/'),
            ('API docs', 'https://shop.preview.test/api/docs/'),
        ])

    def test_should_serve_a_backend_alone_from_the_root(self) -> None:
        self.assertEqual(self.links('backend', 'express'), [
            ('Backend', 'https://shop.preview.test/'),
            ('API docs', 'https://shop.preview.test/api/docs/'),
        ])

    def test_should_not_offer_the_backend_root_as_a_page(self) -> None:
        recipe = ScaffoldRecipe.for_project(seed_starter_project())

        self.assertEqual([link.is_page for link in recipe.links('https://shop.preview.test')], [True, False, True])

    def test_should_give_a_frontend_alone_one_link(self) -> None:
        self.assertEqual(self.links('frontend', ''), [('Frontend', 'https://shop.preview.test/')])


@override_settings(**PREVIEW_SETTINGS)
class ResolutionTests(PreviewedStarters, TestCase):
    def test_should_not_build_before_the_scaffold_is_written(self) -> None:
        self.assertIsNone(ScaffoldRecipe.for_project(seed_starter_project(scaffold_state='pending')))

    def test_should_not_build_starter_code_asked_for_on_its_own(self) -> None:
        with mock.patch.object(ProjectScaffold, 'has_preview', False):
            self.assertIsNone(ScaffoldRecipe.for_project(seed_starter_project()))
