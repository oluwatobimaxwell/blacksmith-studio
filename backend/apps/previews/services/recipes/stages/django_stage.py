from __future__ import annotations

from collections.abc import Iterable

from apps.previews.services.recipes.plan_context import PlanContext
from apps.previews.services.recipes.stages.api_stage import ApiStage
from apps.previews.services.recipes.stages.layout import ScaffoldLayout
from apps.previews.services.recipes.stages.python_health import PYTHON_HEALTH
from apps.previews.services.recipes.stages.shell import Shell

__all__ = ['DjangoStage']


class DjangoStage(ApiStage):
    schema_file = '_schema.yml'

    @property
    def static_dir(self) -> str:
        return '/app/staticfiles'

    def dockerfile(self, layout: ScaffoldLayout, build_args: Iterable[str]) -> str:
        src = layout.backend_dir
        return f'''
FROM {self._image} AS api-base
ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1 PIP_NO_CACHE_DIR=1 PIP_DISABLE_PIP_VERSION_CHECK=1
WORKDIR /app
COPY {src}/requirements.txt ./requirements.txt
RUN pip install -r requirements.txt gunicorn "psycopg[binary]"
COPY {src}/ ./
{Shell.arg_lines(build_args)}RUN python manage.py collectstatic --noinput

FROM api-base AS schema
RUN mkdir -p {self.SCHEMA_DIR} && DJANGO_SETTINGS_MODULE=config.settings.test python manage.py spectacular --file {self.SCHEMA_DIR}/{self.schema_file}

FROM api-base AS api
RUN useradd --uid 10001 --no-create-home --shell /usr/sbin/nologin app
USER 10001
EXPOSE {self.PORT}
CMD ["sh", "-c", "python manage.py migrate --noinput && exec gunicorn config.wsgi:application --bind 0.0.0.0:{self.PORT} --workers 2 --access-logfile -"]
'''

    def env(self, context: PlanContext) -> dict[str, str]:
        db = self.database(context)
        return {
            **self.origin_env(context),
            'DJANGO_ENV': 'production',
            'DJANGO_SECRET_KEY': context.secrets['app'],
            'DJANGO_ALLOWED_HOSTS': context.hostname,
            'CORS_ALLOWED_ORIGINS': context.origin,
            'CSRF_TRUSTED_ORIGINS': context.origin,
            'DB_NAME': db['name'],
            'DB_USER': db['user'],
            'DB_PASSWORD': db['password'],
            'DB_HOST': db['host'],
            'DB_PORT': db['port'],
            'DATABASE_URL': f'postgres://{db["user"]}:{db["password"]}@{db["host"]}:{db["port"]}/{db["name"]}',
            **self.redis_env(context),
        }

    def health(self) -> tuple[str, ...]:
        return ('CMD', 'python', '-c', PYTHON_HEALTH)
