"""Building a release's images, one background job per release."""
from __future__ import annotations

import logging
import threading
import time
from typing import Any

from services.preview_host.server.config import config
from services.preview_host.server.daemon import NodeMemory
from services.preview_host.server.errors import HostError
from services.preview_host.server.naming import Labels, Names
from services.preview_host.server.builds.build_job import BuildJob
from services.preview_host.server.builds.build_state import BuildState
from services.preview_host.server.builds.source_context import SourceContext

logger = logging.getLogger(__name__)

__all__ = ['Builds']


class Builds:
    FORGET_AFTER_SECONDS = 3600

    def __init__(self, client: Any) -> None:
        self._client = client
        self._jobs: dict[tuple[str, str], BuildJob] = {}
        self._lock = threading.Lock()
        self._memory = NodeMemory(client)

    def start(self, job: BuildJob) -> BuildJob:
        # Refused before building, so nobody waits through a build for a
        # release the node cannot run. Outside the lock: it asks the daemon
        # about every container.
        if (job.ref, job.release) not in self._jobs and not self._memory.fits(job.ref, job.memory_mb):
            raise HostError('no_room', 503)
        with self._lock:
            self._forget_old()
            key = (job.ref, job.release)
            existing = self._jobs.get(key)
            if existing is not None:
                return existing
            if self._running() >= config.max_builds:
                raise HostError('at_capacity', 503)
            self._jobs[key] = job
        threading.Thread(target=self._run, args=(job,), daemon=True).start()
        return job

    def get(self, ref: str, release: str) -> BuildJob:
        job = self._jobs.get((ref, release))
        if job is None:
            raise HostError('no such build', 404)
        return job

    def _running(self) -> int:
        return sum(1 for job in self._jobs.values() if job.state == BuildState.RUNNING)

    def _forget_old(self) -> None:
        cutoff = time.time() - self.FORGET_AFTER_SECONDS
        for key, job in list(self._jobs.items()):
            if job.finished_at and job.finished_at < cutoff:
                del self._jobs[key]

    def _run(self, job: BuildJob) -> None:
        deadline = time.monotonic() + config.build_timeout_seconds
        try:
            with SourceContext() as source:
                job.write('Downloading the source')
                source.fetch(job.source_url)
                source.add(job.files)
                for target in job.targets:
                    job.images[target] = self._build(job, source, target, deadline)
            job.state = BuildState.DONE
            job.write('Build finished')
        except HostError as exc:
            job.state, job.error = BuildState.FAILED, exc.reason
            job.write(exc.reason)
        except Exception as exc:
            logger.exception('preview host: build %s crashed', job.release)
            job.state, job.error = BuildState.FAILED, 'The build stopped unexpectedly.'
            job.write(str(exc))
        finally:
            job.finished_at = time.time()

    def _build(self, job: BuildJob, source: SourceContext, target: str, deadline: float) -> str:
        remaining = int(deadline - time.monotonic())
        if remaining <= 0:
            raise HostError('the build ran out of time')
        tag = Names(job.ref).image(job.release, target)
        job.write(f'Building the {job.target_labels.get(target, target).lower()}')
        memory = config.build_memory_mb * 1024 * 1024
        stream = self._client.api.build(
            fileobj=source.tar(),
            custom_context=True,
            dockerfile=job.dockerfile,
            target=target,
            tag=tag,
            buildargs={**self._proxy_args(), **job.build_args},
            network_mode=config.build_network or None,
            container_limits={'memory': memory, 'memswap': memory},
            labels={Labels.OWNER: Labels.OWNER_VALUE, Labels.REF: job.ref, Labels.RELEASE: job.release, Labels.ROLE: Labels.IMAGE},
            rm=True,
            forcerm=True,
            pull=False,
            decode=True,
            timeout=remaining,
        )
        for chunk in stream:
            if time.monotonic() > deadline:
                raise HostError('the build ran out of time')
            if 'error' in chunk:
                raise HostError(str(chunk.get('error') or 'the build failed').strip())
            for line in str(chunk.get('stream') or chunk.get('status') or '').splitlines():
                job.write(line)
        return tag

    @staticmethod
    def _proxy_args() -> dict[str, str]:
        if not config.build_proxy:
            return {}
        return {
            name: config.build_proxy
            for name in ('HTTP_PROXY', 'HTTPS_PROXY', 'http_proxy', 'https_proxy')
        }
