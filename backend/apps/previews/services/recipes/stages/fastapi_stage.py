from __future__ import annotations

import json
from collections.abc import Iterable

from apps.previews.services.recipes.plan_context import PlanContext
from apps.previews.services.recipes.stages.api_stage import ApiStage
from apps.previews.services.recipes.stages.layout import ScaffoldLayout
from apps.previews.services.recipes.stages.python_health import PYTHON_HEALTH
from apps.previews.services.recipes.stages.shell import Shell

__all__ = ['FastApiStage']


#: Alembic's migrations since CLI 0.1.23; a project scaffolded before
#: then has none, and its own `scripts.py init-db` makes the tables.
TABLES = 'if [ -f alembic.ini ]; then python -m alembic upgrade head; else python scripts.py init-db; fi'


class FastApiStage(ApiStage):
    """The scaffold reads SQLite from `DATABASE_URL` and ships no Postgres
    driver, so the image adds psycopg and the URL names it."""

    schema_file = '_schema.json'

    def dockerfile(self, layout: ScaffoldLayout, build_args: Iterable[str]) -> str:
        src = layout.backend_dir
        return f'''
FROM {self._image} AS api-base
ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1 PIP_NO_CACHE_DIR=1 PIP_DISABLE_PIP_VERSION_CHECK=1
WORKDIR /app
COPY {src}/requirements.txt ./requirements.txt
RUN pip install -r requirements.txt "psycopg[binary]"
COPY {src}/ ./
{Shell.arg_lines(build_args)}
FROM api-base AS schema
RUN mkdir -p {self.SCHEMA_DIR} && python scripts.py export-openapi {self.SCHEMA_DIR}/{self.schema_file}

FROM api-base AS api
RUN useradd --uid 10001 --no-create-home --shell /usr/sbin/nologin app
USER 10001
EXPOSE {self.PORT}
CMD ["sh", "-c", "{TABLES} && exec uvicorn app.main:app --host 0.0.0.0 --port {self.PORT} --workers 2 --proxy-headers --forwarded-allow-ips '*'"]
'''

    def env(self, context: PlanContext) -> dict[str, str]:
        db = self.database(context)
        return {
            **self.origin_env(context),
            'SECRET_KEY': context.secrets['app'],
            'DATABASE_URL': f'postgresql+psycopg://{db["user"]}:{db["password"]}@{db["host"]}:{db["port"]}/{db["name"]}',
            # pydantic-settings reads a list setting as JSON.
            'CORS_ORIGINS': json.dumps([context.origin]),
            **self.redis_env(context),
        }

    def health(self) -> tuple[str, ...]:
        return ('CMD', 'python', '-c', PYTHON_HEALTH)
