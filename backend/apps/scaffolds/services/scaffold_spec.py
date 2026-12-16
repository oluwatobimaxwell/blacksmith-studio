"""What the CLI is actually told to do.

One place knows the command. `blacksmith init` takes its answers as
flags and prompts for anything it was not given, and a job that blocks
on a prompt is a job that hangs — so every option a road map can set
has to arrive here as an argument.

Read off `blacksmith init --help` at 0.1.24:

    blacksmith init [name] --type fullstack|backend|frontend
                           --backend django|express|fastapi|spring
                           --frontend react|vue
                           --ai --no-chakra-ui-skill
                           -b <backend port> -f <frontend port>
                           -t <theme colour>

Every one of those that is not passed becomes a question on stdin, and
stdin is `/dev/null` on a worker. The CLI does not hang on the EOF — it
**exits 0 having written nothing**, which is worse, because a caller
checking the exit code believes it worked. Leaving out `-b` did exactly
that to every guided build until it was found: `? Backend port (8000):`
was the last line of every successful-looking run, and the output
directory was empty. So the rule here is absolute — nothing is left to
a default the CLI would ask about. `--backend` joined that list in
0.1.14: a shape with a backend and no framework named stops on
`? Backend framework (django):` and writes nothing. `--frontend` joined
it in 0.1.24, the same way, for a shape with a frontend.

Two questions, not one. `--type` is how much of the product gets
written; `--backend` is what the API half is written in. They are
independent, and the apprentice answers both: the road map fixes
neither the language nor the framework, because a sprint brief says
what to build rather than which library to reach for. What a road map
does still narrow is the shape, through `ScaffoldDefinition.project_types`.

`SHAPES`, `BACKENDS` and `FRONTENDS` are those answers said in words
somebody who has not built one yet can read — `fullstack` is our word,
not theirs. `has_backend` and `has_frontend` ride along on a shape so
a reader can work backwards from the two halves they picked to the
shape that describes them, without keeping a second copy of the rule.

The frontend is the third answer, beside the backend and asked the same
way: React or Vue, recorded on the row so the README, the setup panel
and the preview all describe the repository that was written.
"""

from __future__ import annotations

from django.utils.text import slugify

from apps.scaffolds.definition import ScaffoldDefinition

__all__ = ['ScaffoldSpec']


class ScaffoldSpec:
    """The command, and the words for what it produces.

    An object rather than a module of functions so a second CLI, a
    second flag or a dry run has something to hang off — and so the
    knowledge of what `blacksmith init` takes has one owner rather
    than being spread across whoever imports it.
    """

    #: The CLI's own list. A road map naming anything else would hang
    #: on the prompt it triggers, so the seeder refuses it.
    PROJECT_TYPES: frozenset[str] = frozenset({
        'fullstack', 'backend', 'frontend',
    })

    #: The CLI's own list again, and the reason `--backend` is passed
    #: on every shape that has one.
    BACKEND_FRAMEWORKS: frozenset[str] = frozenset({'django', 'express', 'fastapi', 'spring'})

    #: The CLI's own list, and the reason `--frontend` is passed on
    #: every shape that has one.
    FRONTEND_FRAMEWORKS: frozenset[str] = frozenset({'react', 'vue'})

    #: The CLI's theme presets. Its `--help` matches them as of 0.1.24.
    THEME_COLORS: frozenset[str] = frozenset({
        'default', 'blue', 'green', 'violet', 'red', 'neutral',
    })

    #: What a road map gets when it does not care. `-t` is passed
    #: always: a fullstack run with no theme stops on "Theme preset"
    #: and exits zero having written nothing.
    DEFAULT_THEME = 'default'

    #: The CLI's own default, and what a build started before the
    #: question existed is read as having chosen.
    DEFAULT_BACKEND = 'django'
    DEFAULT_FRONTEND = 'react'

    #: Both halves under one key, so a rule about a framework is written
    #: once and asked of either: `knows('frontend', 'vue')`.
    FRAMEWORKS: dict[str, frozenset[str]] = {
        'backend': BACKEND_FRAMEWORKS, 'frontend': FRONTEND_FRAMEWORKS,
    }
    DEFAULT_FRAMEWORKS: dict[str, str] = {
        'backend': DEFAULT_BACKEND, 'frontend': DEFAULT_FRONTEND,
    }

    #: The CLI's own defaults, passed rather than relied on. These are
    #: ports in the apprentice's own checkout on their own machine, so
    #: the values matter less than the fact that answering them here
    #: stops the CLI asking.
    BACKEND_PORT = '8000'
    FRONTEND_PORT = '5173'

    #: Each shape in the apprentice's terms: what they will be
    #: building, and which halves it writes. No stack line here any
    #: more, because a shape no longer decides one: `stack_for` puts
    #: the halves together once the framework is known.
    SHAPES: dict[str, dict[str, object]] = {
        'fullstack': {
            'label': 'Backend and frontend',
            'blurb': 'The whole product: an API and the screens that use it.',
            'has_backend': True,
            'has_frontend': True,
        },
        'backend': {
            'label': 'Backend only',
            'blurb': 'The API and the data behind it. No screens.',
            'has_backend': True,
            'has_frontend': False,
        },
        'frontend': {
            'label': 'Frontend only',
            'blurb': 'The screens, against data you stub or fetch elsewhere.',
            'has_backend': False,
            'has_frontend': True,
        },
    }

    #: What each backend actually is, read off the CLI's own templates
    #: rather than guessed: `requirements.txt`, `package.json` and
    #: `build.gradle` in `blacksmith-cli`. All serve the same HTTP API,
    #: which is why the choice is the apprentice's and not the road map's.
    BACKENDS: dict[str, dict[str, str]] = {
        'django': {
            'label': 'Django',
            'stack': 'Django · DRF',
            'blurb': 'Python. Models, DRF serializers and viewsets, '
                     'SimpleJWT, an OpenAPI schema from drf-spectacular.',
        },
        'express': {
            'label': 'Express',
            'stack': 'Express · Prisma',
            'blurb': 'TypeScript. Prisma models, Zod schemas, JWT, an '
                     'OpenAPI schema from zod-to-openapi.',
        },
        'fastapi': {
            'label': 'FastAPI',
            'stack': 'FastAPI · SQLAlchemy',
            'blurb': 'Python. SQLAlchemy models, Alembic migrations, '
                     'Pydantic schemas, JWT, and the OpenAPI schema FastAPI '
                     'writes itself.',
        },
        'spring': {
            'label': 'Spring Boot',
            'stack': 'Spring Boot · JPA',
            'blurb': 'Java. Spring Data JPA entities, Flyway migrations, '
                     'Spring Security with JWT, an OpenAPI schema from '
                     'springdoc.',
        },
    }

    FRONTENDS: dict[str, dict[str, str]] = {
        'react': {
            'label': 'React',
            'stack': 'React · Vite',
            'blurb': 'TypeScript. Vite, React Router, TanStack Query and '
                     'Chakra UI, against types generated from the API.',
        },
        'vue': {
            'label': 'Vue 3',
            'stack': 'Vue · Vite',
            'blurb': 'TypeScript. Vite, Vue Router, TanStack Query, Pinia '
                     'and Nuxt UI, against the same types generated from the API.',
        },
    }

    @classmethod
    def choose_message(cls, half: str) -> str:
        """The refusal for a framework the CLI does not write, naming the
        ones it does: "Choose django, express, fastapi or spring." """
        names = sorted(cls.FRAMEWORKS[half])
        return f'Choose {", ".join(names[:-1])} or {names[-1]}.'

    @classmethod
    def refusal(cls, backend_framework: str = '', frontend_framework: str = '') -> str:
        """Why these answers cannot be written, or blank when they can.
        Every path that starts a scaffold asks this one question."""
        for half, framework in (('backend', backend_framework), ('frontend', frontend_framework)):
            if not cls.knows(half, framework):
                return f'{framework} is not a {half} the CLI can write. {cls.choose_message(half)}'
        return ''

    # ── which halves a shape writes ────────────────────────────────

    @classmethod
    def has_backend(cls, project_type: str) -> bool:
        return bool(cls.SHAPES.get(project_type, {}).get('has_backend'))

    @classmethod
    def has_frontend(cls, project_type: str) -> bool:
        return bool(cls.SHAPES.get(project_type, {}).get('has_frontend'))

    # ── the words ──────────────────────────────────────────────────

    @classmethod
    def shape(cls, project_type: str) -> dict:
        """One shape, said in words. Bare for a type nobody knows.

        `stack` is what that shape writes with the default backend,
        which is what somebody gets who never touches the question.
        """
        known = cls.SHAPES.get(project_type)
        if known is None:
            return {
                'value': project_type,
                'label': project_type,
                'stack': '',
                'blurb': '',
                'has_backend': False,
                'has_frontend': False,
            }
        return {
            'value': project_type,
            'label': known['label'],
            'stack': cls.stack_for(project_type),
            'blurb': known['blurb'],
            'has_backend': known['has_backend'],
            'has_frontend': known['has_frontend'],
        }

    @classmethod
    def backend(cls, framework: str) -> dict:
        """One backend framework, said in words."""
        return cls._option(cls.BACKENDS, framework)

    @classmethod
    def frontend(cls, framework: str) -> dict:
        """One frontend framework, said in words."""
        return cls._option(cls.FRONTENDS, framework)

    @staticmethod
    def _option(catalogue: dict[str, dict[str, str]], value: str) -> dict:
        known = catalogue.get(value)
        if known is None:
            return {'value': value, 'label': value, 'stack': '', 'blurb': ''}
        return {'value': value, **known}

    @classmethod
    def stack_for(cls, project_type: str, backend_framework: str = '') -> str:
        """What this ends up written in, as one line.

        Assembled from the halves rather than written out per shape:
        three shapes times two backends is six strings to keep in step,
        and the two that would drift are the ones nobody reads.
        """
        parts = []
        if cls.has_backend(project_type):
            chosen = cls.backend_for(project_type, backend_framework)
            parts.append(cls.BACKENDS[chosen]['stack'])
        if cls.has_frontend(project_type):
            parts.append(cls.FRONTENDS[cls.frontend_for(project_type)]['stack'])
        return ' · '.join(parts)

    @classmethod
    def options(cls) -> dict:
        """Everything the two pickers are built from.

        Served rather than written out on the client, because the CLI's
        lists are the CLI's: a second copy in TypeScript drifts the day
        a framework is added, and the copy that drifts is the one that
        offers something the CLI will stop and ask about.
        """
        return {
            'project_types': [
                cls.shape(value) for value in cls._ordered(cls.SHAPES)
            ],
            'backend_frameworks': [
                cls.backend(value) for value in cls._ordered(cls.BACKENDS)
            ],
            'frontend_frameworks': [
                cls.frontend(value) for value in cls._ordered(cls.FRONTENDS)
            ],
        }

    @staticmethod
    def _ordered(catalogue: dict) -> list[str]:
        """Definition order, which is the order they are offered in.

        `dict` keeps insertion order and the sets above are only ever
        membership tests, so the two cannot disagree about what exists
        while this decides what comes first.
        """
        return list(catalogue)

    # ── resolving what was actually chosen ─────────────────────────

    @classmethod
    def shape_for(
        cls, scaffold: ScaffoldDefinition, project_type: str = '',
    ) -> str:
        """Which shape is actually being written.

        What they confirmed, unless it is blank or something this road
        map does not offer — then what the definition assumes. Its own
        method because the command is not the only thing that needs
        the answer: the README written beside it describes that shape,
        and a README describing a different one is worse than none.
        """
        if project_type and scaffold.offers(project_type):
            return project_type
        return scaffold.project_type

    @classmethod
    def knows(cls, half: str, framework: str) -> bool:
        """Whether this answer can be written as it was given.

        Blank can: it means the CLI's own default. A framework this
        list does not hold cannot, and must stop the scaffold rather
        than reach `backend_for`, which would write the default in its
        place. A worker still running code from before a framework was
        added did exactly that: the apprentice chose Spring Boot, the
        row said so, and the repository got Django.
        """
        return not framework or framework in cls.FRAMEWORKS[half]

    @classmethod
    def backend_for(
        cls, project_type: str, backend_framework: str = '',
    ) -> str:
        """Which backend is actually being written, or blank for a
        shape that writes none.

        Blank in, default out: a build started before the question
        existed, or a road map taken without answering it, gets what
        the CLI would have chosen anyway. Something we do not know
        gets the default too rather than reaching the command — the
        CLI exits 1 on an unknown framework, and the serializers
        already refuse one, so anything arriving here is a row written
        before the list changed.
        """
        return cls._written('backend', cls.has_backend(project_type), backend_framework)

    @classmethod
    def frontend_for(
        cls, project_type: str, frontend_framework: str = '',
    ) -> str:
        """Which frontend is actually being written, or blank for a shape
        that writes none. Blank in, React out, as every row written
        before the question existed has."""
        return cls._written('frontend', cls.has_frontend(project_type), frontend_framework)

    @classmethod
    def _written(cls, half: str, has_half: bool, framework: str) -> str:
        if not has_half:
            return ''
        if framework in cls.FRAMEWORKS[half]:
            return framework
        return cls.DEFAULT_FRAMEWORKS[half]

    @classmethod
    def folder_name(cls, name: str) -> str:
        """The name the CLI is given, which is also the folder it writes
        into: the project's name as a slug.

        Not the name as it reads. A work trial's project is "Backend
        Engineering: Ada", and Python will not make a virtual
        environment under a path with a `:` in it (it is the PATH
        separator), so the CLI wrote the Django half and then failed.
        Spaces and other punctuation are no better in a folder that
        tools have to work in. The readable name still heads the README.
        """
        return slugify(name) or 'project'

    @classmethod
    def argv(
        cls,
        *,
        name: str,
        scaffold: ScaffoldDefinition,
        project_type: str = '',
        backend_framework: str = '',
        frontend_framework: str = '',
    ) -> list[str]:
        """The exact command, as a list — never a shell string.

        A project name reaches this from a road map and, on the
        fallback path, from something the apprentice typed.
        `shell=False` with an argv list is what keeps a name containing
        a semicolon a bad name rather than a command.

        `project_type` is what the apprentice confirmed. Blank, or a
        shape this road map does not offer, falls back to what the road
        map assumes — a build row written before the choice existed
        must still scaffold the thing its sprints were written for.

        `--backend` goes on only where there is a backend to write.
        The CLI validates it whatever the shape, so passing it on a
        frontend-only run would be accepted and ignored, and a command
        naming a framework for a project that has none is a command
        somebody reading the console has to work out.
        """
        shape = cls.shape_for(scaffold, project_type)
        argv = [
            'blacksmith', 'init', cls.folder_name(name),
            '--type', shape,
            # Always, even for a shape that does not use one. An
            # unanswered port is a prompt, and a prompt is a run that
            # writes nothing and calls it success.
            '-b', cls.BACKEND_PORT,
            '-f', cls.FRONTEND_PORT,
            '-t', scaffold.theme_color or cls.DEFAULT_THEME,
        ]
        backend = cls.backend_for(shape, backend_framework)
        if backend:
            argv += ['--backend', backend]
        # Since 0.1.24 a shape with a frontend and no `--frontend` stops
        # on "Frontend framework" and writes nothing, so it always goes on.
        frontend = cls.frontend_for(shape, frontend_framework)
        if frontend:
            argv += ['--frontend', frontend]
        # `--ai` is the one answer that cannot be given both ways:
        # the CLI has the flag but no `--no-ai`, so a definition that
        # turned skills off would reach `? Set up AI coding support`
        # and write nothing. `BlueprintSeeder` refuses that definition
        # rather than leaving the trap armed here.
        if scaffold.with_ai_skills:
            argv.append('--ai')
        return argv
