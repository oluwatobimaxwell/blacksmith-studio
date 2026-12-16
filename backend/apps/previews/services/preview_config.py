"""The backend's half of the preview settings, read in one place."""

from __future__ import annotations

from dataclasses import dataclass

from django.conf import settings

__all__ = ['PreviewConfig']


@dataclass(frozen=True)
class PreviewConfig:
    enabled: bool
    domain: str
    host_url: str
    host_token: str
    push_deploys: bool
    addons: tuple[str, ...]
    secret_seed: str
    build_timeout_seconds: int
    python_image: str
    node_image: str
    java_image: str
    web_image: str

    @classmethod
    def load(cls) -> 'PreviewConfig':
        return cls(
            enabled=settings.PREVIEWS_ENABLED,
            domain=settings.PREVIEW_DOMAIN,
            host_url=settings.PREVIEW_HOST_URL,
            host_token=settings.PREVIEW_HOST_TOKEN,
            push_deploys=settings.PREVIEW_PUSH_DEPLOYS,
            addons=tuple(settings.PREVIEW_ADDONS),
            secret_seed=settings.PREVIEW_SECRET_SEED,
            build_timeout_seconds=settings.PREVIEW_BUILD_TIMEOUT_SECONDS,
            python_image=settings.PREVIEW_PYTHON_IMAGE,
            node_image=settings.PREVIEW_NODE_IMAGE,
            java_image=settings.PREVIEW_JAVA_IMAGE,
            web_image=settings.PREVIEW_WEB_IMAGE,
        )

    @property
    def available(self) -> bool:
        return self.enabled and bool(self.domain and self.host_url and self.host_token)
