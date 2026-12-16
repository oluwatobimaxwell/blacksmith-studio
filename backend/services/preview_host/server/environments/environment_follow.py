"""An environment followed as it runs: what its app services print, and
each time one of its containers starts, stops or changes health."""
from __future__ import annotations

import logging
import queue
import threading
import time
from functools import partial
from typing import Any, Iterator

from services.preview_host.server.naming import Labels

logger = logging.getLogger(__name__)

__all__ = ['EnvironmentFollow']


class EnvironmentFollow:
    #: The container events that change what the services report.
    CHANGES = frozenset({'start', 'die', 'restart', 'health_status', 'destroy', 'oom'})
    #: Said this often when nothing else is, so a reader that went away is noticed and the stream never looks stuck.
    ALIVE_SECONDS = 15

    def __init__(self, client: Any, environments: Any) -> None:
        self._client = client
        self._environments = environments

    def stream(self, ref: str, seconds: float) -> Iterator[dict]:
        """`{'service', 'lines'}` for what a service printed since the last, `{'changed': True}` once for any changes,
        `{'alive': True}` when quiet; for `seconds`, then the daemon's streams are closed."""
        until = time.monotonic() + seconds
        found: queue.Queue[dict] = queue.Queue()
        streams = [self._events(ref, seconds, found)]
        for service, container in self._environments.newest(ref, role=Labels.APP).items():
            streams.append(self._logs(service, container, found))
        try:
            while (left := until - time.monotonic()) > 0:
                try:
                    first = found.get(timeout=min(left, self.ALIVE_SECONDS))
                except queue.Empty:
                    yield {'alive': True}
                    continue
                yield from self._grouped([first, *self._waiting(found)])
        finally:
            for stream in streams:
                self._close(stream)

    @staticmethod
    def _waiting(found: queue.Queue) -> list[dict]:
        waiting = []
        while True:
            try:
                waiting.append(found.get_nowait())
            except queue.Empty:
                return waiting

    @staticmethod
    def _grouped(items: list[dict]) -> Iterator[dict]:
        lines: dict[str, list[str]] = {}
        for item in items:
            if 'line' in item:
                lines.setdefault(item['service'], []).append(item['line'])
        for service, printed in lines.items():
            yield {'service': service, 'lines': printed}
        if any(item.get('changed') for item in items):
            yield {'changed': True}

    def _logs(self, service: str, container: Any, found: queue.Queue) -> Any:
        stream = container.logs(stream=True, follow=True, since=int(time.time()), timestamps=True)
        self._pump(stream, partial(self._lines, service, found=found))
        return stream

    def _events(self, ref: str, seconds: int, found: queue.Queue) -> Any:
        stream = self._client.events(
            filters={'type': 'container', 'label': f'{Labels.REF}={ref}'}, decode=True, until=int(time.time()) + seconds,
        )
        self._pump(stream, partial(self._changed, found=found))
        return stream

    @classmethod
    def _changed(cls, event: Any, *, found: queue.Queue) -> None:
        status = str((event or {}).get('status') or (event or {}).get('Action') or '')
        if status.split(':', 1)[0] in cls.CHANGES:
            found.put({'changed': True})

    @staticmethod
    def _lines(service: str, chunk: Any, *, found: queue.Queue) -> None:
        text = chunk.decode('utf-8', 'replace') if isinstance(chunk, bytes) else str(chunk)
        for line in text.splitlines():
            if line.strip():
                found.put({'service': service, 'line': line})

    @classmethod
    def _pump(cls, stream: Any, each: Any) -> None:
        threading.Thread(target=cls._read, args=(stream, each), daemon=True).start()

    @staticmethod
    def _read(stream: Any, each: Any) -> None:
        try:
            for item in stream:
                each(item)
        except Exception:
            logger.debug('preview host: a followed stream ended', exc_info=True)

    @staticmethod
    def _close(stream: Any) -> None:
        try:
            stream.close()
        except Exception:
            logger.debug('preview host: could not close a followed stream', exc_info=True)
