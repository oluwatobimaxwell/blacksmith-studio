from __future__ import annotations

from collections.abc import Iterable

from apps.previews.services.recipes.plan_context import PlanContext
from apps.previews.services.recipes.stages.api_stage import ApiStage
from apps.previews.services.recipes.stages.layout import ScaffoldLayout
from apps.previews.services.recipes.stages.shell import Shell

__all__ = ['SpringStage']

#: The image has bash and nothing to make a request with, so an open
#: port counts: the server is up once Spring is listening.
HEALTH = 'exec 3<>/dev/tcp/127.0.0.1/8000'


class SpringStage(ApiStage):
    """Built with the image's own Gradle rather than the scaffold's
    wrapper, which would download Gradle again on every build. The
    scaffold reads a JDBC URL with its credentials in it, and Flyway
    migrates when the server starts, so there is no step for tables."""

    schema_file = '_schema.json'

    def dockerfile(self, layout: ScaffoldLayout, build_args: Iterable[str]) -> str:
        src = layout.backend_dir
        return f'''
FROM {self._image} AS api-base
WORKDIR /app
COPY {src}/ ./
{Shell.arg_lines(build_args)}RUN {Shell.JVM_PROXY} && gradle bootJar --no-daemon --console=plain

FROM api-base AS schema
RUN mkdir -p {self.SCHEMA_DIR} && {Shell.JVM_PROXY} && gradle exportOpenApi -Pout={self.SCHEMA_DIR}/{self.schema_file} --no-daemon --console=plain

FROM api-base AS api
RUN useradd --uid 10001 --no-create-home --shell /usr/sbin/nologin app
USER 10001
EXPOSE {self.PORT}
CMD ["java", "-jar", "/app/build/libs/app.jar"]
'''

    def env(self, context: PlanContext) -> dict[str, str]:
        db = self.database(context)
        return {
            **self.origin_env(context),
            'SERVER_PORT': str(self.PORT),
            # Behind the preview's proxy: the address a reader used, not the container's.
            'SERVER_FORWARD_HEADERS_STRATEGY': 'framework',
            'SECRET_KEY': context.secrets['app'],
            'DATABASE_URL': (
                f'jdbc:postgresql://{db["host"]}:{db["port"]}/{db["name"]}'
                f'?user={db["user"]}&password={db["password"]}'
            ),
            'CORS_ORIGINS': context.origin,
            **self.redis_env(context),
        }

    def health(self) -> tuple[str, ...]:
        return ('CMD', 'bash', '-c', HEALTH)
