"""The README a scaffolded repository opens with.

The CLI ships no README template, so without this the first file
anybody opens in the project they just made is GitHub's stub: the
repository's own name on a line by itself.

What matters here is that it describes the project that was actually
written. A backend-only project told to run `blacksmith sync` — which
the CLI refuses outside fullstack — or to check a frontend it does not
have, sends somebody looking for a fault that is in the README.

Two answers decide that now, not one: the shape says which halves
exist, and the backend framework says what the API half is. An Express
project told to run `manage.py` is the same failure as a frontend-only
one told to run migrations.
"""

from __future__ import annotations

from django.test import SimpleTestCase

from apps.scaffolds.definition import ScaffoldDefinition
from apps.scaffolds.services import ScaffoldReadme


def render(shape: str, backend: str = '', frontend: str = '', **kwargs) -> str:
    return ScaffoldReadme(
        name=kwargs.pop('name', 'Harbour'),
        scaffold=ScaffoldDefinition(project_types=(shape,)),
        project_type=shape,
        backend_framework=backend,
        frontend_framework=frontend,
        **kwargs,
    ).render()


class VueReadmeTests(SimpleTestCase):
    """A Vue frontend described as itself: Nuxt UI, Pinia, composables."""

    def setUp(self) -> None:
        self.readme = render('fullstack', frontend='vue')

    def test_should_name_the_frontend_that_was_written(self) -> None:
        self.assertIn('Vue 3', self.readme)
        self.assertIn('Nuxt UI', self.readme)
        self.assertNotIn('Chakra', self.readme)

    def test_should_lay_out_the_tree_it_actually_wrote(self) -> None:
        self.assertIn('composables/', self.readme)
        self.assertNotIn('hooks/', self.readme)

    def test_should_say_eject_keeps_a_vue_project(self) -> None:
        self.assertIn('plain Django and Vue 3 project', self.readme)


class FullstackReadmeTests(SimpleTestCase):
    def setUp(self) -> None:
        self.readme = render('fullstack')

    def test_should_name_both_halves_of_the_stack(self) -> None:
        self.assertIn('Django', self.readme)
        self.assertIn('React', self.readme)

    def test_should_show_where_both_halves_answer(self) -> None:
        self.assertIn('localhost:8000', self.readme)
        self.assertIn('localhost:5173', self.readme)

    def test_should_lay_out_both_trees(self) -> None:
        self.assertIn('backend/', self.readme)
        self.assertIn('frontend/', self.readme)

    def test_should_offer_the_command_that_bridges_them(self) -> None:
        """`sync` regenerates the frontend's types from the backend's
        schema, which is only a thing a fullstack project has."""
        self.assertIn('blacksmith sync', self.readme)

    def test_should_put_the_env_file_in_the_half_that_owns_it(self) -> None:
        """A fullstack project keeps the backend in `backend/`, so
        that is where its `.env` is."""
        self.assertIn('backend/.env.example', self.readme)


class BackendReadmeTests(SimpleTestCase):
    def setUp(self) -> None:
        self.readme = render('backend')

    def test_should_describe_only_the_half_that_exists(self) -> None:
        self.assertIn('Django', self.readme)
        self.assertNotIn('frontend/', self.readme)
        self.assertNotIn('Vite', self.readme)

    def test_should_not_offer_a_command_the_cli_would_refuse(self) -> None:
        self.assertNotIn('blacksmith sync', self.readme)

    def test_should_still_scaffold_resources(self) -> None:
        """`make:resource` writes a model and a serializer, so it
        needs a backend rather than a frontend."""
        self.assertIn('blacksmith make:resource', self.readme)

    def test_should_ask_for_the_env_file_where_it_actually_is(self) -> None:
        """A backend-only project *is* the backend: the CLI writes it
        at the repository root, so there is no `backend/` to open. The
        README said `backend/.env.example` for years, which is a first
        instruction that fails on a folder that does not exist."""
        self.assertIn('`.env.example`', self.readme)
        self.assertNotIn('backend/.env', self.readme)

    def test_should_promise_a_plain_django_project_on_the_way_out(
        self,
    ) -> None:
        self.assertIn('keep a plain Django project', self.readme)


class FrontendReadmeTests(SimpleTestCase):
    def setUp(self) -> None:
        self.readme = render('frontend')

    def test_should_describe_only_the_half_that_exists(self) -> None:
        self.assertIn('React', self.readme)
        self.assertNotIn('backend/', self.readme)
        self.assertNotIn('Django REST Framework', self.readme)

    def test_should_not_send_them_looking_for_a_database(self) -> None:
        """There is none, so setup does not run migrations and the
        README must not say it does."""
        self.assertNotIn('migrations', self.readme)
        self.assertNotIn('.env', self.readme)

    def test_should_not_offer_backend_commands(self) -> None:
        self.assertNotIn('blacksmith make:resource', self.readme)
        self.assertNotIn('blacksmith backend', self.readme)


class RoadMapReadmeTests(SimpleTestCase):
    """A build with a road map behind it already had a README of its
    own. It leads, and the technical half goes under it."""

    INTRO = '# Clinic appointment booking\n\nA place to book a doctor.'

    def test_should_keep_the_road_maps_own_words_first(self) -> None:
        readme = render('fullstack', intro=self.INTRO)

        self.assertTrue(readme.startswith(self.INTRO))
        self.assertIn('A place to book a doctor.', readme)

    def test_should_add_the_technical_half_under_it(self) -> None:
        readme = render('fullstack', intro=self.INTRO)

        self.assertIn('## What this is built with', readme)
        self.assertIn('## Where the code lives', readme)

    def test_should_title_itself_when_there_is_no_road_map(self) -> None:
        self.assertTrue(render('backend', name='Harbour').startswith('# Harbour'))


class ShapeResolutionTests(SimpleTestCase):
    """The README has to describe the shape that was actually written,
    which is the CLI command's answer rather than the raw request."""

    def test_should_fall_back_to_what_the_definition_assumes(self) -> None:
        readme = ScaffoldReadme(
            name='Harbour',
            scaffold=ScaffoldDefinition(project_types=('backend',)),
            # A shape this definition does not offer. `ScaffoldSpec`
            # falls back, and so must this.
            project_type='frontend',
        ).render()

        self.assertIn('Django', readme)
        self.assertNotIn('Vite', readme)


class ExpressReadmeTests(SimpleTestCase):
    """The same shape, written in the other backend.

    Every line that names a file, a folder or a command has to move
    with the framework. A Prisma project told its models live in
    `apps/`, or handed a `manage.py` example, is a README describing
    somebody else's repository.
    """

    def setUp(self) -> None:
        self.readme = render('fullstack', backend='express')

    def test_should_name_the_backend_that_was_written(self) -> None:
        self.assertIn('Express 5', self.readme)
        self.assertIn('Prisma', self.readme)
        self.assertIn('Zod', self.readme)

    def test_should_not_describe_the_other_backend(self) -> None:
        self.assertNotIn('Django', self.readme)
        self.assertNotIn('SimpleJWT', self.readme)
        self.assertNotIn('drf-spectacular', self.readme)

    def test_should_lay_out_the_tree_it_actually_wrote(self) -> None:
        self.assertIn('prisma/', self.readme)
        self.assertIn('schema.prisma', self.readme)
        self.assertIn('src/modules/', self.readme.replace('\n', ''))
        self.assertNotIn('manage.py', self.readme)
        self.assertNotIn('requirements.txt', self.readme)

    def test_should_forward_backend_commands_to_npm(self) -> None:
        """`blacksmith backend` runs `manage.py` on Django and `npm`
        on Express, so an example of the wrong one fails first try."""
        self.assertIn('blacksmith backend run migrate', self.readme)
        self.assertNotIn('createsuperuser', self.readme)

    def test_should_keep_the_frontend_half_unchanged(self) -> None:
        """Both backends serve the same HTTP API, which is the whole
        reason the choice is offered: the React half is identical."""
        self.assertIn('React', self.readme)
        self.assertIn('blacksmith sync', self.readme)
        self.assertIn('localhost:5173', self.readme)

    def test_should_promise_a_plain_express_project_on_the_way_out(
        self,
    ) -> None:
        self.assertIn('keep a plain Express and React project', self.readme)


class FastApiReadmeTests(SimpleTestCase):
    """A FastAPI project described as itself: Alembic for the tables,
    and every CLI command, which all run on it as of 0.1.23."""

    def setUp(self) -> None:
        self.readme = render('fullstack', backend='fastapi')

    def test_should_name_the_backend_that_was_written(self) -> None:
        self.assertIn('FastAPI', self.readme)
        self.assertIn('SQLAlchemy', self.readme)
        self.assertIn('Alembic', self.readme)
        self.assertNotIn('Django', self.readme)
        self.assertNotIn('Prisma', self.readme)

    def test_should_lay_out_the_tree_it_actually_wrote(self) -> None:
        self.assertIn('migrations/', self.readme)
        self.assertIn('alembic.ini', self.readme)
        self.assertNotIn('init-db', self.readme)
        self.assertNotIn('manage.py', self.readme)

    def test_should_set_it_up_with_the_cli(self) -> None:
        self.assertIn('blacksmith setup     #', self.readme)
        self.assertNotIn('setup:frontend', self.readme)

    def test_should_forward_backend_commands_to_python(self) -> None:
        self.assertIn('blacksmith backend alembic upgrade head', self.readme)
        self.assertIn('make:resource', self.readme)


class SpringReadmeTests(SimpleTestCase):
    """A Spring Boot project described as itself: Java, Gradle, Flyway."""

    def setUp(self) -> None:
        self.readme = render('fullstack', backend='spring')

    def test_should_name_the_backend_that_was_written(self) -> None:
        self.assertIn('Spring Boot', self.readme)
        self.assertIn('Flyway', self.readme)
        self.assertIn('springdoc', self.readme)
        self.assertNotIn('Django', self.readme)
        self.assertNotIn('Prisma', self.readme)

    def test_should_lay_out_the_tree_it_actually_wrote(self) -> None:
        self.assertIn('build.gradle', self.readme)
        self.assertIn('db/migration/', self.readme)
        self.assertNotIn('requirements.txt', self.readme)
        self.assertNotIn('package.json', self.readme)

    def test_should_say_setup_does_not_migrate(self) -> None:
        """Flyway migrates when the server starts, not during setup."""
        self.assertIn('blacksmith setup     # Gradle, dependencies, compile', self.readme)

    def test_should_forward_backend_commands_to_gradle(self) -> None:
        self.assertIn('blacksmith backend test', self.readme)
        self.assertIn('Flyway migration', self.readme)

    def test_should_ask_for_a_long_enough_secret(self) -> None:
        self.assertIn('at least 32 characters', self.readme)

    def test_should_promise_a_plain_spring_project_on_the_way_out(self) -> None:
        self.assertIn('keep a plain Spring Boot and React project', self.readme)


class BackendDefaultTests(SimpleTestCase):
    """What a caller who never answered the question gets.

    Blank is the ordinary case for every build started before the
    question existed, and the answer has to be the CLI's own default
    rather than nothing: a README describing no backend at all on a
    project that has one is worse than one describing the wrong one.
    """

    def test_should_read_a_blank_answer_as_the_cli_default(self) -> None:
        self.assertEqual(render('backend'), render('backend', 'django'))

    def test_should_ignore_a_framework_on_a_shape_with_no_backend(
        self,
    ) -> None:
        readme = render('frontend', backend='express')

        self.assertNotIn('Express', readme)
        self.assertNotIn('Prisma', readme)
