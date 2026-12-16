"""`ScaffoldReadme` — the README a scaffolded repository opens with.

The CLI writes none, and GitHub's stub is the repository's own name on
a line by itself. So the first file anybody opens in the project they
just made said nothing about it: not what it is written in, not how to
start it, not where anything lives.

What goes in is decided by two answers. The shape says which halves
exist: a backend-only project has no `frontend/` to describe and no
`sync` to run, and instructions that mention both teach somebody their
project is broken. The backend framework says what the API half is,
and it changes more than a word: Django keeps models in `apps/`,
Express in `prisma/schema.prisma` and Spring Boot in Java packages
under `src/main/java/app`, and `blacksmith backend` forwards to
`manage.py`, `npm`, `python -m` or `./gradlew`. Each section here is
built from those two rather than written once per combination.

Where a road map is behind the build, its own README leads and this
follows under it: what you are building is the more interesting half,
and it is the half somebody chose.
"""

from __future__ import annotations

from apps.scaffolds.definition import ScaffoldDefinition
from apps.scaffolds.services.scaffold_spec import ScaffoldSpec

__all__ = ['ScaffoldReadme']

#: What each half is actually written in, read off the CLI's own
#: templates rather than guessed: `requirements.txt`, the two
#: `package.json` files and `build.gradle` in `blacksmith-cli`.
BACKEND_STACK: dict[str, list[str]] = {
    'django': [
        '**Django** with **Django REST Framework** for the API.',
        '**SimpleJWT** for authentication, against a custom user model in '
        '`apps/users`.',
        '**drf-spectacular** for the OpenAPI schema, served at '
        '`/api/schema/` and browsable at `/api/docs/`.',
    ],
    'express': [
        '**Express 5** in **TypeScript** for the API.',
        '**Prisma** for the models and the migrations, against the schema '
        'in `prisma/schema.prisma`.',
        '**Zod** for validating every request, and **zod-to-openapi** for '
        'the OpenAPI schema, served at `/api/schema/` and browsable at '
        '`/api/docs/`.',
        '**JWT** for authentication, in `src/modules/auth`.',
    ],
    'fastapi': [
        '**FastAPI** for the API, served by **uvicorn**.',
        '**SQLAlchemy** for the models, **Alembic** for the migrations in '
        '`migrations/`, and **Pydantic** for request and response shapes.',
        '**JWT** for authentication, in `app/routers/auth.py`.',
        'The OpenAPI schema FastAPI writes itself, served at '
        '`/api/schema/` and browsable at `/api/docs/`.',
    ],
    'spring': [
        '**Spring Boot** in **Java 17+** for the API, built with **Gradle**.',
        '**Spring Data JPA** for the models, and **Flyway** for the '
        'migrations in `src/main/resources/db/migration`, applied when '
        'the server starts.',
        '**Spring Security** with **JWT** for authentication, in '
        '`src/main/java/app/auth`.',
        '**springdoc** for the OpenAPI schema, served at `/api/schema/` '
        'and browsable at `/api/docs/`.',
    ],
}
FRONTEND_STACK: dict[str, list[str]] = {
    'react': [
        '**React** with **Vite** for the dev server and the build.',
        '**Chakra UI** for components, and **React Router** for routes.',
        '**TanStack Query** for every call to the API, so caching and '
        'refetching are decided in one place.',
    ],
    'vue': [
        '**Vue 3** with `<script setup>` and **Vite** for the dev server '
        'and the build.',
        '**Nuxt UI** on Tailwind CSS for components, **Vue Router** for '
        'routes, and **Pinia** for the session.',
        '**TanStack Query** for every call to the API, so caching and '
        'refetching are decided in one place.',
    ],
}

BACKEND_TREE: dict[str, str] = {
    'django': """backend/
├── config/
│   ├── settings/        # base, development, production
│   └── urls.py          # where routes are mounted
├── apps/
│   └── users/           # the custom user model, and auth
├── utils/               # shared helpers, base model
├── manage.py
└── requirements.txt""",
    'express': """backend/
├── prisma/
│   └── schema.prisma    # your models, and the migrations they generate
├── src/
│   ├── config/          # environment, OpenAPI, Zod setup
│   ├── db/              # the Prisma client, made once
│   ├── middleware/      # authentication, validation, error handling
│   ├── modules/
│   │   └── auth/        # register, log in, refresh
│   ├── utils/           # errors, pagination, tokens
│   ├── app.ts           # where routes are mounted
│   └── index.ts
├── package.json
└── tsconfig.json""",
    'fastapi': """backend/
├── app/
│   ├── routers/
│   │   └── auth.py      # register, log in, refresh
│   ├── config.py        # settings, read from the environment
│   ├── db.py            # the engine and the session
│   └── main.py          # where routers are mounted
├── migrations/          # Alembic, one file per change to the tables
├── tests/
├── alembic.ini
├── scripts.py           # export-openapi
└── requirements.txt""",
    'spring': """backend/
├── src/
│   ├── main/
│   │   ├── java/app/
│   │   │   ├── auth/            # register, log in, refresh
│   │   │   ├── config/          # security, OpenAPI, settings
│   │   │   ├── users/           # the user entity and repository
│   │   │   └── Application.java
│   │   └── resources/
│   │       ├── application.yml  # settings, read from the environment
│   │       └── db/migration/    # Flyway, one file per change to the tables
│   └── test/
├── build.gradle
└── gradlew""",
}

#: `{generated}` differs by shape: only a fullstack project can run
#: `blacksmith sync`, and pointing a frontend-only one at a command the
#: CLI refuses is worse than saying nothing.
FRONTEND_TREE: dict[str, str] = {
    'react': """frontend/
└── src/
    ├── api/
    │   ├── generated/   # {generated}
    │   └── hooks/       # your queries and mutations
    ├── pages/           # one folder per page
    ├── features/        # auth, and anything else that spans pages
    ├── router/          # routes and layouts
    ├── shared/          # components and hooks used across pages
    └── styles/""",
    'vue': """frontend/
└── src/
    ├── api/
    │   ├── generated/    # {generated}
    │   └── composables/  # your queries and mutations
    ├── pages/            # one folder per page
    ├── features/         # auth, and anything else that spans pages
    ├── router/           # routes, guards and layouts
    ├── shared/           # components and composables used across pages
    └── theme/""",
}

#: What `make:resource` writes on the frontend side.
RESOURCE_FRONTEND: dict[str, str] = {
    'react': ', plus the hooks and pages that use them.',
    'vue': ', plus the composables and pages that use them.',
}

#: What `.env` holds, which is not the same list on both. Somebody
#: told to set a Django secret key in an Express project goes looking
#: for a setting that is not there.
ENV_CONTENTS: dict[str, str] = {
    'django': 'the secret key, the database URL',
    'express': 'the JWT secret, the database URL',
    'fastapi': 'the secret key, the database URL, the allowed origins',
    'spring': 'the secret key (at least 32 characters), the database URL, '
              'the allowed origins',
}

#: What `blacksmith backend` forwards to: `manage.py`, `npm`, `python -m`
#: or `./gradlew`. An example of the wrong one is an example that fails
#: on the first try.
BACKEND_COMMAND_EXAMPLE: dict[str, tuple[str, str]] = {
    'django': (
        '`blacksmith backend <command>`',
        'Run a Django management command, e.g. '
        '`blacksmith backend createsuperuser`.',
    ),
    'express': (
        '`blacksmith backend <command>`',
        'Run an npm script in the backend, e.g. '
        '`blacksmith backend run migrate`.',
    ),
    'fastapi': (
        '`blacksmith backend <module>`',
        'Run a Python module in the backend, e.g. '
        '`blacksmith backend alembic upgrade head`.',
    ),
    'spring': (
        '`blacksmith backend <task>`',
        'Run a Gradle task in the backend, e.g. `blacksmith backend test`.',
    ),
}

#: What `make:resource` writes on the backend.
RESOURCE_BACKEND: dict[str, str] = {
    'django': 'Scaffold a model, serializer, viewset and routes',
    'express': (
        'Scaffold a Prisma model, Zod schemas, a service, a controller '
        'and routes'
    ),
    'fastapi': (
        'Scaffold a SQLAlchemy model, Pydantic schemas, a service, a '
        'router and its migration'
    ),
    'spring': (
        'Scaffold an entity, a repository, a service, a controller, its '
        'request and response records and the Flyway migration'
    ),
}


#: What to change before `blacksmith sync` is worth running.
SYNC_AFTER: dict[str, str] = {
    'django': 'a serializer or a route.',
    'express': 'a Zod schema or a route.',
    'fastapi': 'a Pydantic schema or a route.',
    'spring': 'a request or response record, or a controller.',
}


class ScaffoldReadme:
    """The README for one scaffolded project."""

    def __init__(
        self,
        *,
        name: str,
        scaffold: ScaffoldDefinition,
        project_type: str = '',
        backend_framework: str = '',
        frontend_framework: str = '',
        intro: str = '',
    ) -> None:
        self._name = name
        self._intro = intro.strip()
        #: Resolved the same way the CLI command is, so the README
        #: cannot describe a different project from the one written.
        self._shape = ScaffoldSpec.shape_for(scaffold, project_type)
        #: Blank for a shape with no backend, which is what every
        #: `_has_backend` branch below is guarded on anyway.
        self._backend = ScaffoldSpec.backend_for(
            self._shape, backend_framework,
        )
        #: Blank for a shape with no frontend, React for one written
        #: before the question existed.
        self._frontend = ScaffoldSpec.frontend_for(
            self._shape, frontend_framework,
        )

    @property
    def _has_backend(self) -> bool:
        return ScaffoldSpec.has_backend(self._shape)

    @property
    def _has_frontend(self) -> bool:
        return ScaffoldSpec.has_frontend(self._shape)

    def render(self) -> str:
        sections = [
            self._heading(),
            self._stack(),
            self._setup(),
            self._structure(),
            self._commands(),
        ]
        return '\n\n'.join(section for section in sections if section) + '\n'

    # -- sections ------------------------------------------------------

    def _heading(self) -> str:
        """The road map's own README, where there is one.

        Kept whole and put first rather than summarised: it says what
        is being built, which is what somebody opened the repository
        to find out.
        """
        if self._intro:
            return self._intro
        return f'# {self._name}'

    def _stack(self) -> str:
        lines = ['## What this is built with', '']
        shape = ScaffoldSpec.shape(self._shape)
        lines.append(f'{shape["blurb"]}')
        lines.append('')
        if self._has_backend:
            lines += [f'- {item}' for item in BACKEND_STACK[self._backend]]
        if self._has_frontend:
            lines += [f'- {item}' for item in FRONTEND_STACK[self._frontend]]
        return '\n'.join(lines)

    def _setup(self) -> str:
        """Everything between cloning and a running project.

        `blacksmith setup` does the whole of it, whichever backend is
        underneath: a virtualenv and pip on the Python ones, npm and
        Prisma on Express, Gradle on Spring Boot. So the first
        instruction is one line rather than a checklist somebody can get
        half through.
        """
        lines = [
            '## Setting it up',
            '',
            "You need the CLI once: `npm install -g blacksmith-cli`.",
            '',
            '```bash',
            f'blacksmith setup     # {self._what_setup_does()}',
            'blacksmith dev       # start it',
            '```',
            '',
        ]
        lines.append(self._where_it_answers())
        if self._has_backend:
            lines += [
                '',
                f'Copy `{self._backend_path}.env.example` to '
                f'`{self._backend_path}.env` before the first run. It is '
                'ignored by git and holds '
                f'{ENV_CONTENTS[self._backend]} and anything else this '
                'project should not carry in its history.',
            ]
        return '\n'.join(lines)

    @property
    def _backend_path(self) -> str:
        """Where the backend sits, with its trailing slash.

        A fullstack project keeps it in `backend/`; a backend-only one
        is the backend, and telling somebody to open `backend/.env` in
        a repository whose root is the backend sends them looking for
        a folder that is not there.
        """
        return 'backend/' if self._shape == 'fullstack' else ''

    def _what_setup_does(self) -> str:
        """Only what this shape actually has. A frontend-only project
        told about migrations goes looking for a database it does not
        have."""
        if not self._has_backend:
            return 'dependencies'
        if self._backend == 'express':
            return 'dependencies, Prisma client, migrations'
        if self._backend == 'spring':
            # Flyway migrates when the server starts, not here.
            return 'Gradle, dependencies, compile'
        return 'dependencies, database, migrations'

    def _where_it_answers(self) -> str:
        api = f'The API answers on `http://localhost:{ScaffoldSpec.BACKEND_PORT}`'
        app = (
            'the app on '
            f'`http://localhost:{ScaffoldSpec.FRONTEND_PORT}`'
        )
        if self._shape == 'fullstack':
            return f'{api}, and {app}.'
        if self._has_backend:
            return f'{api}.'
        return f'The app answers on `http://localhost:{ScaffoldSpec.FRONTEND_PORT}`.'

    def _structure(self) -> str:
        trees = []
        if self._has_backend:
            trees.append(BACKEND_TREE[self._backend])
        if self._has_frontend:
            trees.append(FRONTEND_TREE[self._frontend].format(
                generated=(
                    'written by `blacksmith sync` — do not edit'
                    if self._shape == 'fullstack'
                    else 'API types — do not edit by hand'
                ),
            ))
        body = '\n\n'.join(trees)
        return f'## Where the code lives\n\n```\n{body}\n```'

    def _commands(self) -> str:
        """The handful worth knowing, and only the ones this shape has.

        `sync` is fullstack-only — the CLI refuses it outright
        elsewhere — and `make:resource` writes a model and a schema,
        so it needs a backend to write them into.
        """
        rows = [('`blacksmith dev`', 'Run it locally.')]
        if self._shape == 'fullstack':
            rows.append((
                '`blacksmith sync`',
                'Regenerate the frontend API types and hooks from the '
                'backend schema. Run it after changing '
                + (
                    SYNC_AFTER.get(self._backend, 'a serializer or a route.')
                ),
            ))
        if self._has_backend and self._backend in RESOURCE_BACKEND:
            rows.append((
                '`blacksmith make:resource Post`',
                RESOURCE_BACKEND[self._backend]
                + (RESOURCE_FRONTEND[self._frontend]
                   if self._has_frontend else '.'),
            ))
        if self._has_backend and self._backend in BACKEND_COMMAND_EXAMPLE:
            rows.append(BACKEND_COMMAND_EXAMPLE[self._backend])
        if self._has_frontend:
            rows.append((
                '`blacksmith frontend <command>`',
                'Run an npm command in the frontend, e.g. '
                '`blacksmith frontend install axios`.',
            ))
        rows.append((
            '`blacksmith eject`',
            'Remove Blacksmith and keep a plain '
            + self._plain_stack_name()
            + ' project. Nothing here is a dependency on us.',
        ))

        lines = ['## Day to day', '', '| Command | What it does |', '| --- | --- |']
        lines += [f'| {command} | {what} |' for command, what in rows]
        return '\n'.join(lines)

    def _plain_stack_name(self) -> str:
        frontend = (
            ScaffoldSpec.FRONTENDS[self._frontend]['label'] if self._has_frontend else ''
        )
        if not self._has_backend:
            return frontend
        backend = ScaffoldSpec.BACKENDS[self._backend]['label']
        if self._has_frontend:
            return f'{backend} and {frontend}'
        return backend
