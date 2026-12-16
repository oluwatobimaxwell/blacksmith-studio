"""`DockerCli` — one `docker` command run to its end, for what the Docker API has no call for."""

from __future__ import annotations

import logging
import subprocess

__all__ = ['DockerCli']

logger = logging.getLogger('agent')

#: Long enough for a service to be scaled and settle, which `--detach=false` waits for.
SECONDS = 600


class DockerCli:
    @staticmethod
    def run(args: list[str], seconds: int = SECONDS) -> str:
        """What it printed, given `seconds` to finish. A command that fails raises, its error in the runner logs."""
        done = subprocess.run(['docker', *args], capture_output=True, text=True, timeout=seconds, check=False)
        if done.returncode != 0:
            logger.error('docker %s failed: %s', ' '.join(args[:3]), done.stderr.strip()[-2000:])
            raise RuntimeError(f'docker {args[0]} exited with {done.returncode}')
        return done.stdout
