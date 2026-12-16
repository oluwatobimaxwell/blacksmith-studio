"""Everything the preview host decides, read once from the environment.

A caller names an environment, a release and a plan. Which runtime,
what each container may consume, which networks exist and how the edge
reaches them is decided here and nowhere else.
"""
from __future__ import annotations

from utils.env import csv, flag, fraction, number, real, text


class Config:
    def __init__(self) -> None:
        self.auth_token = text('PREVIEW_HOST_TOKEN')
        self.port = number('PREVIEW_HOST_PORT', 8780)
        self.log_level = text('PREVIEW_HOST_LOG_LEVEL', 'INFO')
        self.max_request_bytes = 1024 * 1024

        self.domain = text('PREVIEW_DOMAIN').lower().strip('.')
        #: Where a visitor to a paused or missing preview is sent.
        self.app_url = text('PREVIEW_APP_URL', 'https://app.blacksmithexp.dev').rstrip('/')
        #: Empty runs the daemon's default runtime. `runsc` on a node
        #: with gVisor installed.
        self.runtime = text('PREVIEW_RUNTIME')

        self.edge_container = text('PREVIEW_EDGE_CONTAINER', 'preview-edge')
        self.edge_entrypoint = text('PREVIEW_EDGE_ENTRYPOINT', 'websecure')
        #: Empty serves plain http, for a node with no certificate.
        self.cert_resolver = text('PREVIEW_CERT_RESOLVER')
        #: Attached to every preview router, e.g. the edge's retry, so a
        #: request that reaches a release being retired tries the new one.
        self.edge_middlewares = text('PREVIEW_EDGE_MIDDLEWARES')
        #: How long a healthy release serves beside the old one before the
        #: old one stops: the edge needs a moment to see the new servers.
        self.handover_seconds = number('PREVIEW_HANDOVER_SECONDS', 5)

        self.build_network = text('PREVIEW_BUILD_NETWORK', 'preview-build')
        self.build_proxy = text('PREVIEW_BUILD_PROXY')
        self.build_memory_mb = number('PREVIEW_BUILD_MEMORY_MB', 3072)
        self.build_timeout_seconds = number('PREVIEW_BUILD_TIMEOUT_SECONDS', 1200)
        self.max_builds = number('PREVIEW_MAX_BUILDS', 2)
        self.build_log_lines = number('PREVIEW_BUILD_LOG_LINES', 2000)
        self.source_max_mb = number('PREVIEW_SOURCE_MAX_MB', 200)
        self.source_hosts = tuple(
            host.lower()
            for host in csv('PREVIEW_SOURCE_HOSTS', default=('codeload.github.com', 'api.github.com'))
        )

        #: What an app container gets when a release names no size.
        self.app_cpus = fraction('PREVIEW_APP_CPUS', 0.5)
        self.app_memory_mb = number('PREVIEW_APP_MEMORY_MB', 512)
        #: The most a release's size can ask for, whatever the plan says.
        self.max_app_cpus = real('PREVIEW_MAX_APP_CPUS', 2.0)
        self.max_app_memory_mb = number('PREVIEW_MAX_APP_MEMORY_MB', 2048)
        self.app_pids = number('PREVIEW_APP_PIDS', 256)
        self.health_timeout_seconds = number('PREVIEW_HEALTH_TIMEOUT_SECONDS', 240)
        #: What every running preview container may hold between them. Zero
        #: takes the node's memory less what is kept back for builds, this
        #: host and whatever else shares the node.
        self.memory_budget_mb = number('PREVIEW_MEMORY_BUDGET_MB', 0)
        self.memory_reserved_mb = number('PREVIEW_MEMORY_RESERVED_MB', 2048)

        self.postgres_image = text('PREVIEW_POSTGRES_IMAGE', 'postgres:16-alpine')
        self.postgres_memory_mb = number('PREVIEW_POSTGRES_MEMORY_MB', 256)
        self.redis_image = text('PREVIEW_REDIS_IMAGE', 'redis:7-alpine')
        self.redis_memory_mb = number('PREVIEW_REDIS_MEMORY_MB', 64)
        self.max_redis_memory_mb = number('PREVIEW_MAX_REDIS_MEMORY_MB', 256)
        self.addon_cpus = fraction('PREVIEW_ADDON_CPUS', 0.25)

        self.images_kept = max(1, number('PREVIEW_IMAGES_KEPT', 2))
        self.wake_enabled = flag('PREVIEW_WAKE_ENABLED', default=True)
        self.wake_cooldown_seconds = number('PREVIEW_WAKE_COOLDOWN_SECONDS', 30)

    def owns_hostname(self, hostname: str) -> bool:
        """A preview's address: one label under the domain, as the edge's
        waker matches it. Deeper names (the API's `api.node.<domain>`) are not."""
        host = (hostname or '').lower().split(':')[0]
        label = host.removesuffix(f'.{self.domain}')
        return bool(self.domain) and host.endswith(f'.{self.domain}') and bool(label) and '.' not in label


config = Config()
