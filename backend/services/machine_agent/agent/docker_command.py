"""`DockerCommand` — a `docker` command run without holding the agent's loop, and never waited on for ever."""

from __future__ import annotations

import asyncio
import logging

__all__ = ['DockerCommand']

logger = logging.getLogger('agent')

#: How long a short read from the Docker CLI may take before it is stopped.
READ_SECONDS = 60


class DockerCommand:
    """The async sibling of `DockerCli`, for short reads: what it prints, or nothing when it fails or runs past its time,
    which kills it. A stuck `docker` binary then costs one empty answer, not a deploy waiting for ever."""

    @staticmethod
    async def output(args: list[str], timeout: float = READ_SECONDS) -> tuple[int, str]:
        """Its exit code and what it printed; -1 and nothing when it ran past `timeout`."""
        process = await asyncio.create_subprocess_exec(*args, stdout=asyncio.subprocess.PIPE, stderr=asyncio.subprocess.DEVNULL)
        try:
            output, _ = await asyncio.wait_for(process.communicate(), timeout)
        except asyncio.TimeoutError:
            logger.warning('Stopped `%s` after %ss.', ' '.join(args[:3]), int(timeout))
            process.kill()
            await process.wait()
            return -1, ''
        return process.returncode or 0, output.decode('utf-8', 'replace')
