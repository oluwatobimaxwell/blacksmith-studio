from __future__ import annotations

from abc import ABC, abstractmethod
from collections.abc import Iterable

from apps.previews.services.recipes.plan_context import PlanContext
from apps.previews.services.recipes.service_plan import ServicePlan
from apps.previews.services.recipes.stages.layout import ScaffoldLayout

__all__ = ['ApiStage']


class ApiStage(ABC):
    """The backend half: an `api-base` stage, a `schema` stage, an `api` target."""

    TARGET = 'api'
    PORT = 8000
    SCHEMA_DIR = '/schema'
    #: Where both scaffolds serve their interactive API reference.
    DOCS_PATH = '/api/docs/'
    #: What a backend commonly calls its own public address. Set to the
    #: preview's origin, at build time and at runtime, so settings that
    #: insist on one load.
    ORIGIN_VARIABLES = ('FRONTEND_URL', 'SITE_URL', 'APP_URL', 'PUBLIC_URL', 'BACKEND_URL', 'BASE_URL')

    def __init__(self, base_image: str) -> None:
        self._image = base_image

    @property
    @abstractmethod
    def schema_file(self) -> str:
        ...

    @abstractmethod
    def dockerfile(self, layout: ScaffoldLayout, build_args: Iterable[str]) -> str:
        """`build_args` names what a build step may read, see `build_args`."""

    @abstractmethod
    def env(self, context: PlanContext) -> dict[str, str]:
        """The variables the preview manages for this backend."""
        ...

    @abstractmethod
    def health(self) -> tuple[str, ...]:
        ...

    @property
    def static_dir(self) -> str:
        """Collected static files, for the web image to serve. Empty for none."""
        return ''

    def service(self, context: PlanContext, paths: tuple[str, ...]) -> ServicePlan:
        return ServicePlan(
            name='api', label='Backend', kind='api', target=self.TARGET, port=self.PORT, paths=paths,
            env=self.runtime_env(context), health=self.health(),
        )

    def runtime_env(self, context: PlanContext) -> dict[str, str]:
        """The project's own variables, under the ones the preview manages."""
        return {**context.backend_variables(), **self.env(context)}

    def build_args(self, context: PlanContext) -> dict[str, str]:
        """The runtime environment, secrets swapped for stand-ins: settings
        that refuse to load without them load for a build step too."""
        return self.runtime_env(context.for_build())


    @classmethod
    def origin_env(cls, context: PlanContext) -> dict[str, str]:
        return {name: context.origin for name in cls.ORIGIN_VARIABLES}


    @staticmethod
    def database(context: PlanContext) -> dict[str, str]:
        postgres = context.addons['postgres']
        return {
            'name': 'app',
            'user': 'app',
            'password': context.secrets['postgres'],
            'host': postgres['host'],
            'port': str(postgres['port']),
        }

    @staticmethod
    def redis_env(context: PlanContext) -> dict[str, str]:
        redis = context.addons.get('redis')
        return {'REDIS_URL': f'redis://{redis["host"]}:{redis["port"]}/0'} if redis else {}
