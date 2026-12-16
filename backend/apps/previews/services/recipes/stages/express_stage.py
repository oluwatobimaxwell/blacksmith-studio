from __future__ import annotations

from collections.abc import Iterable

from apps.previews.services.recipes.plan_context import PlanContext
from apps.previews.services.recipes.stages.api_stage import ApiStage
from apps.previews.services.recipes.stages.layout import ScaffoldLayout
from apps.previews.services.recipes.stages.shell import Shell

__all__ = ['ExpressStage']

HEALTH = (
    'fetch("http://127.0.0.1:8000/api/schema/")'
    '.then(() => process.exit(0), () => process.exit(1))'
)


class ExpressStage(ApiStage):
    """The scaffold's Prisma schema says SQLite. The build context's copy
    is switched to Postgres; their repository is left as it is."""

    schema_file = '_schema.json'

    def dockerfile(self, layout: ScaffoldLayout, build_args: Iterable[str]) -> str:
        src = layout.backend_dir
        return f'''
FROM {self._image} AS api-base
WORKDIR /app
COPY {src}/package*.json ./
COPY {src}/prisma ./prisma
RUN {Shell.NPM_INSTALL}
COPY {src}/ ./
{Shell.arg_lines(build_args)}RUN sed -i 's/provider *= *"sqlite"/provider = "postgresql"/' prisma/schema.prisma \\
 && npx prisma generate \\
 && npm run build

FROM api-base AS schema
RUN mkdir -p {self.SCHEMA_DIR} && npm run openapi -- {self.SCHEMA_DIR}/{self.schema_file}

FROM api-base AS api
ENV NODE_ENV=production
USER node
EXPOSE {self.PORT}
CMD ["sh", "-c", "npx prisma db push --skip-generate && exec node dist/index.js"]
'''

    def env(self, context: PlanContext) -> dict[str, str]:
        db = self.database(context)
        return {
            **self.origin_env(context),
            'NODE_ENV': 'production',
            'PORT': str(self.PORT),
            'DATABASE_URL': f'postgresql://{db["user"]}:{db["password"]}@{db["host"]}:{db["port"]}/{db["name"]}',
            'JWT_SECRET': context.secrets['app'],
            'CORS_ALLOWED_ORIGINS': context.origin,
            **self.redis_env(context),
        }

    def health(self) -> tuple[str, ...]:
        return ('CMD', 'node', '-e', HEALTH)
