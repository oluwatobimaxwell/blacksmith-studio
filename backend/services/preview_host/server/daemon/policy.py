"""What every preview container is allowed, whoever asked for it."""
from __future__ import annotations

from typing import Any

from services.preview_host.server.config import config
from services.preview_host.server.daemon.resources import Resources

__all__ = ['Policy']


class Policy:
    #: The official Postgres and Redis entrypoints drop to their own
    #: user with gosu and chown their data directory first.
    ADDON_CAPS = ['CHOWN', 'SETUID', 'SETGID', 'DAC_OVERRIDE', 'FOWNER']

    def app(self, resources: Resources | None = None) -> dict[str, Any]:
        resources = resources or Resources.default()
        return {
            **self._common(),
            'nano_cpus': int(resources.cpus * 1_000_000_000),
            'mem_limit': f'{resources.memory_mb}m',
            'memswap_limit': f'{resources.memory_mb}m',
            'pids_limit': config.app_pids,
            'cap_drop': ['ALL'],
        }

    def addon(self, memory_mb: int) -> dict[str, Any]:
        return {
            **self._common(),
            'nano_cpus': int(config.addon_cpus * 1_000_000_000),
            'mem_limit': f'{memory_mb}m',
            'memswap_limit': f'{memory_mb}m',
            'pids_limit': 128,
            'cap_drop': ['ALL'],
            'cap_add': self.ADDON_CAPS,
        }

    @staticmethod
    def _common() -> dict[str, Any]:
        options: dict[str, Any] = {
            'detach': True,
            'security_opt': ['no-new-privileges'],
            'restart_policy': {'Name': 'unless-stopped'},
            'log_config': {'Type': 'json-file', 'Config': {'max-size': '5m', 'max-file': '2'}},
        }
        if config.runtime:
            options['runtime'] = config.runtime
        return options
