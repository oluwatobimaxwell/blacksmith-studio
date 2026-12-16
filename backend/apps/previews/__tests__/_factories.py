"""Projects with starter code, and preview settings."""

from __future__ import annotations

from unittest import mock

from apps.scaffolds.models import ProjectScaffold, ScaffoldState
from apps.projects.models import Project
from apps.sprints.services.__tests__._factories import seed_user

from apps.previews.services import PreviewConfig

PREVIEW_SETTINGS = {
    'PREVIEWS_ENABLED': True,
    'PREVIEW_DOMAIN': 'preview.test',
    'PREVIEW_SCHEME': 'https',
    'PREVIEW_HOST_URL': 'http://preview-host:8780',
    'PREVIEW_HOST_TOKEN': 'token',
    'PREVIEW_PUSH_DEPLOYS': True,
    'PREVIEW_ADDONS': ['postgres', 'redis'],
    'PREVIEW_SECRET_SEED': 'seed',
}


class PreviewedStarters:
    """Mixin for test cases: the projects they seed have a preview, which starter code alone does not bring."""

    @classmethod
    def setUpClass(cls) -> None:
        cls.enterClassContext(mock.patch.object(ProjectScaffold, 'has_preview', True))
        super().setUpClass()


def config(**overrides) -> PreviewConfig:
    values = {
        'enabled': True, 'domain': 'preview.test', 'host_url': 'http://preview-host:8780',
        'host_token': 'token', 'push_deploys': True,
        'addons': ('postgres', 'redis'), 'secret_seed': 'seed', 'build_timeout_seconds': 1500,
        'python_image': 'python:3.12-slim', 'node_image': 'node:22-slim', 'java_image': 'gradle:9.8.1-jdk21',
        'web_image': 'nginxinc/nginx-unprivileged:1.27-alpine',
    }
    values.update(overrides)
    return PreviewConfig(**values)


def seed_starter_project(
    *, project_type: str = 'fullstack', framework: str = 'django',
    scaffold_state: str = ScaffoldState.READY, email: str = 'builder@example.com',
) -> Project:
    user = seed_user(email)
    project = Project.objects.create(
        user=user, name='Corner Shop Storefront', archetype='startup-senior',
        specialization='fullstack', setup_path='new',
        repo_full_name='builder/corner-shop', github_installation_id=42,
    )
    ProjectScaffold.objects.create(
        project=project, project_type=project_type,
        backend_framework=framework, scaffold_state=scaffold_state,
    )
    return project
