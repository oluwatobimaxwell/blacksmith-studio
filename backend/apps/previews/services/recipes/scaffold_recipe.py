"""A project scaffolded by `blacksmith init`, built the way its own CI
builds it. We wrote the scaffold, so we know its shape without asking."""

from __future__ import annotations

from apps.projects.models import Project
from apps.scaffolds.services import ScaffoldRecords

from apps.previews.services.preview_config import PreviewConfig
from apps.previews.services.recipes.build_plan import BuildPlan
from apps.previews.services.recipes.plan_context import PlanContext
from apps.previews.services.recipes.preview_link import PreviewLink
from apps.previews.services.recipes.recipe import Recipe
from apps.previews.services.recipes.service_plan import ServicePlan
from apps.previews.services.recipes.stages import (
    ApiStage,
    DjangoStage,
    ExpressStage,
    FastApiStage,
    ScaffoldLayout,
    SpringStage,
    WebStage,
)

__all__ = ['ScaffoldRecipe']


class ScaffoldRecipe(Recipe):
    DOCKERFILE = '.preview/Dockerfile'
    #: Each backend the CLI writes, its stage, and the base image it builds on.
    API_STAGES: dict[str, tuple[type[ApiStage], str]] = {
        'django': (DjangoStage, 'python_image'),
        'express': (ExpressStage, 'node_image'),
        'fastapi': (FastApiStage, 'python_image'),
        'spring': (SpringStage, 'java_image'),
    }
    API_PATHS = ('/api', '/admin')

    @classmethod
    def for_project(cls, project: Project, config: PreviewConfig | None = None) -> 'ScaffoldRecipe | None':
        record = ScaffoldRecords.of(project)
        if record is None or not record.has_preview or not record.is_scaffold_written:
            return None
        layout = ScaffoldLayout(record.project_type)
        if not (layout.has_backend or layout.has_frontend):
            return None
        if layout.has_backend and record.backend_framework not in cls.API_STAGES:
            return None
        return cls(layout, record.backend_framework, config or PreviewConfig.load())

    def __init__(self, layout: ScaffoldLayout, framework: str, config: PreviewConfig) -> None:
        self._layout = layout
        self._api = self._api_stage(framework, config) if layout.has_backend else None
        self._web = WebStage(config.node_image, config.web_image) if layout.has_frontend else None
        self.required_addons = ('postgres',) if self._api else ()

    def plan(self, context: PlanContext) -> BuildPlan:
        dockerfile = ''
        files: dict[str, str] = {}
        targets: list[str] = []
        services: list[ServicePlan] = []
        if self._api is not None:
            dockerfile += self._api.dockerfile(self._layout, self._api.build_args(context))
            targets.append(self._api.TARGET)
            services.append(self._api.service(context, self.API_PATHS if self._web else ('/',)))
        if self._web is not None:
            dockerfile += self._web.dockerfile(self._layout, self._api, self._frontend_args(context))
            files.update(self._web.files())
            targets.append(self._web.TARGET)
            services.append(self._web.service(('/',)))
        files[self.DOCKERFILE] = dockerfile.lstrip()
        return BuildPlan(
            files=files,
            dockerfile=self.DOCKERFILE,
            targets=tuple(targets),
            build_args=self._build_args(context),
            services=tuple(services),
        )

    def links(self, origin: str) -> list[PreviewLink]:
        base = origin.rstrip('/')
        links: list[PreviewLink] = []
        if self._web:
            links.append(PreviewLink(kind='frontend', label='Frontend', url=f'{base}/'))
        if self._api:
            api_root = f'{base}/api/' if self._web else f'{base}/'
            links.append(PreviewLink(kind='backend', label='Backend', url=api_root, is_page=False))
            links.append(PreviewLink(kind='docs', label='API docs', url=f'{base}{self._api.DOCS_PATH}'))
        return links

    def managed_values(self, context: PlanContext) -> dict[str, dict[str, str]]:
        return {
            'backend': self._api.env(context) if self._api else {},
            'frontend': {'VITE_API_URL': context.origin} if self._api and self._web else {},
        }

    def managed_keys(self) -> dict[str, frozenset[str]]:
        values = self.managed_values(PlanContext.placeholder())
        return {target: frozenset(pairs) for target, pairs in values.items()}

    def _build_args(self, context: PlanContext) -> dict[str, str]:
        args = self._api.build_args(context) if self._api else {}
        if self._web:
            args.update(self._frontend_args(context))
        return args

    def _frontend_args(self, context: PlanContext) -> dict[str, str]:
        """The project's frontend variables, under the address of its own backend."""
        args = context.frontend_variables()
        if self._api:
            args['VITE_API_URL'] = context.origin
        return args

    @classmethod
    def _api_stage(cls, framework: str, config: PreviewConfig) -> ApiStage:
        stage, image = cls.API_STAGES[framework]
        return stage(getattr(config, image))
