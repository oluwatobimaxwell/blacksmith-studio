"""HTTP routing for the launcher.

One route per verb, and a bearer token on every one of them.
Without the token anything that can reach this service can start a
container as root on the host, which is precisely the thing this
service exists to stop being true of the Celery worker.
"""
from __future__ import annotations

import base64
import binascii
import json
import logging
import threading
from http.server import BaseHTTPRequestHandler
from typing import Any
from urllib.parse import parse_qs, urlparse

from services.launcher.server.capacity import Capacity
from services.launcher.server.config import config
from services.launcher.server.containers import Containers
from services.launcher.server.errors import LauncherError

logger = logging.getLogger(__name__)


class LauncherHandler(BaseHTTPRequestHandler):
    server_version = 'blacksmith-launcher/1'
    _containers = Containers()
    _capacity = Capacity()
    #: The server answers each request on its own thread, so two creates
    #: could both count the same free slot and both start. One at a time
    #: from the count to the start.
    _creating = threading.Lock()

    def log_message(self, fmt: str, *args: Any) -> None:
        level = logging.DEBUG if self.path == '/health' else logging.INFO
        logger.log(level, '%s %s', self.address_string(), fmt % args)

    # ── routes ─────────────────────────────────────────────────────

    def do_GET(self) -> None:  # noqa: N802 — stdlib API
        route = urlparse(self.path)
        if route.path == '/health':
            self._send(200, {'ok': True})
            return
        if not self._allowed():
            return
        if route.path == '/capacity':
            running = len(self._containers.find(
                config.OWNER_LABEL, config.OWNER_VALUE,
            ))
            self._send(200, {
                'ok': True, 'running': running,
                'limit': self._capacity.limit(),
            })
            return
        if route.path == '/volumes':
            sized = (parse_qs(route.query).get('sized') or ['1'])[0] != '0'
            self._answer('list the volumes', lambda: {'volumes': [
                {'ref': ref, 'bytes': size} for ref, size in self._containers.volumes.sizes(sized=sized).items()
            ]})
            return
        if route.path == '/containers':
            query = parse_qs(route.query)
            label = (query.get('label') or [''])[0]
            value = (query.get('value') or [''])[0]
            self._send(200, {'ok': True,
                             'containers': self._containers.find(label, value)})
            return
        if route.path.endswith('/stats'):
            try:
                self._send(200, {'ok': True, **self._containers.stats(route.path.split('/')[2])})
            except LauncherError as exc:
                self._send(502, {'ok': False, 'reason': str(exc)[:300]})
            return
        if route.path.endswith('/logs'):
            container_id = route.path.split('/')[2]
            tail = self._tail((parse_qs(route.query).get('tail') or ['50'])[0])
            if tail is None:
                self._send(400, {'ok': False, 'reason': 'bad_tail'})
                return
            self._send(200, {'ok': True,
                             'output': self._containers.logs(container_id, tail)})
            return
        self._send(404, {'ok': False, 'reason': 'not_found'})

    def do_POST(self) -> None:  # noqa: N802 — stdlib API
        if not self._allowed():
            return
        route = urlparse(self.path).path
        payload = self._body()
        if payload is None:
            return

        if route == '/containers':
            self._create(payload)
            return
        if route == '/toolchains':
            self._toolchains(payload)
            return
        if route.endswith('/exec'):
            self._exec(route.split('/')[2], payload)
            return
        parts = route.split('/')
        if len(parts) == 4 and parts[1] == 'volumes' and parts[3] in ('archive', 'restore'):
            (self._archive if parts[3] == 'archive' else self._restore)(parts[2], payload)
            return
        self._send(404, {'ok': False, 'reason': 'not_found'})

    def do_DELETE(self) -> None:  # noqa: N802 — stdlib API
        if not self._allowed():
            return
        parts = urlparse(self.path).path.split('/')
        if len(parts) == 3 and parts[1] == 'volumes':
            if not self._safe(parts[2]):
                self._send(400, {'ok': False, 'reason': 'bad_request'})
                return
            self._containers.volumes.remove(parts[2])
            self._send(200, {'ok': True})
            return
        if len(parts) != 3 or parts[1] != 'containers':
            self._send(404, {'ok': False, 'reason': 'not_found'})
            return
        self._containers.remove(parts[2])
        self._send(200, {'ok': True})

    # ── the two that do something ──────────────────────────────────

    def _create(self, payload: dict) -> None:
        ref = str(payload.get('ref') or '').strip()
        role = str(payload.get('role') or '').strip()
        token = str(payload.get('token') or '').strip()
        if not self._safe(ref) or not role:
            self._send(400, {'ok': False, 'reason': 'bad_request'})
            return
        if not self._is_token(token):
            # Refused rather than started open: a sandbox whose agent
            # answers anyone can be driven from any other on the network.
            self._send(400, {'ok': False, 'reason': 'bad_token'})
            return
        with self._creating:
            self._create_if_room(ref, role, token)

    def _create_if_room(self, ref: str, role: str, token: str) -> None:
        running = len(self._containers.find(
            config.OWNER_LABEL, config.OWNER_VALUE,
        ))
        if not self._capacity.has_room(running):
            # Refused at the door rather than started and starved.
            # `mem_limit` is a ceiling, not a reservation, so the node
            # would happily take this one and then kill something
            # mid-run with no explanation that names memory.
            logger.info(
                'launcher: at capacity (%s running), refusing %s',
                running, ref,
            )
            self._send(503, {
                'ok': False, 'reason': 'at_capacity', 'running': running,
            })
            return

        try:
            made = self._containers.create(ref=ref, role=role, token=token)
        except LauncherError as exc:
            logger.warning('launcher: could not create %s — %s', ref, exc)
            self._send(502, {'ok': False, 'reason': str(exc)[:300]})
            return
        self._send(200, {'ok': True, **made})

    def _exec(self, container_id: str, payload: dict) -> None:
        argv = payload.get('argv')
        if not isinstance(argv, list) or not all(
            isinstance(part, str) for part in argv
        ):
            self._send(400, {'ok': False, 'reason': 'bad_argv'})
            return
        try:
            self._send(200, {'ok': True,
                             **self._containers.run_in(container_id, argv)})
        except LauncherError as exc:
            self._send(502, {'ok': False, 'reason': str(exc)[:300]})

    # A volume goes to the bucket or comes back through the signed URLs the
    # backend gave, with the box's own key: the launcher holds no credential
    # of the bucket's.

    def _archive(self, ref: str, payload: dict) -> None:
        key, parts, part_bytes = self._key(payload.get('key')), payload.get('parts'), payload.get('part_bytes')
        if not self._safe(ref) or key is None or not self._urls(parts) or not isinstance(part_bytes, int) or part_bytes not in config.PART_BYTES_RANGE:
            self._send(400, {'ok': False, 'reason': 'bad_request'})
            return
        self._answer(f'archive the volume of {ref}', lambda: {
            'parts': self._containers.volumes.archive(ref, parts=parts, key=key, part_bytes=part_bytes),
        })

    def _restore(self, ref: str, payload: dict) -> None:
        key, url = self._key(payload.get('key')), payload.get('url')
        if not self._safe(ref) or key is None or not self._urls([url]):
            self._send(400, {'ok': False, 'reason': 'bad_request'})
            return
        self._answer(f'restore the volume of {ref}', lambda: self._containers.volumes.restore(ref, url=url, key=key) or {})

    def _answer(self, what: str, call) -> None:
        """200 with what `call` answers, or 502 with why it could not."""
        try:
            self._send(200, {'ok': True, **call()})
        except LauncherError as exc:
            logger.warning('launcher: could not %s — %s', what, exc)
            self._send(502, {'ok': False, 'reason': str(exc)[:300]})

    def _toolchains(self, payload: dict) -> None:
        """Install what sandboxes need into the shared toolchains. Answers
        which it took; the rest a sandbox installs for itself."""
        tools = payload.get('tools')
        if not isinstance(tools, list) or not all(isinstance(tool, str) for tool in tools) or len(tools) > 20:
            self._send(400, {'ok': False, 'reason': 'bad_request'})
            return
        self._answer('install toolchains', lambda: {'installed': self._containers.toolchains.install(tools)})

    @staticmethod
    def _key(raw: Any) -> bytes | None:
        try:
            key = base64.b64decode(str(raw or ''), validate=True)
        except (binascii.Error, ValueError):
            return None
        return key if len(key) == 32 else None

    @staticmethod
    def _urls(urls: Any) -> bool:
        return isinstance(urls, list) and bool(urls) and all(
            isinstance(url, str) and url.startswith(('https://', 'http://')) for url in urls
        )

    # ── the door ───────────────────────────────────────────────────

    def _allowed(self) -> bool:
        """A shared bearer token. Compared in full rather than by
        prefix, and a missing configured token refuses everything —
        an unauthenticated launcher is worse than none."""
        if not config.auth_token:
            logger.error('launcher: no token configured, refusing')
            self._send(503, {'ok': False, 'reason': 'not_configured'})
            return False
        offered = self.headers.get('Authorization', '')
        if offered != f'Bearer {config.auth_token}':
            self._send(401, {'ok': False, 'reason': 'unauthorized'})
            return False
        return True

    @staticmethod
    def _safe(ref: str) -> bool:
        """A row id and nothing else. It becomes a container name, so
        anything that is not plainly one is refused rather than
        sanitised — sanitising invites guessing at what was meant."""
        return bool(ref) and len(ref) <= 64 and all(
            c.isalnum() or c in '-_.' for c in ref
        )

    @staticmethod
    def _tail(raw: str) -> int | None:
        """How many log lines were asked for, or None for anything that
        is not a count."""
        try:
            tail = int(raw)
        except ValueError:
            return None
        return tail if tail >= 0 else None

    @staticmethod
    def _is_token(token: str) -> bool:
        """Long, and only characters that survive an environment variable."""
        return 32 <= len(token) <= 128 and all(c.isalnum() or c in '-_' for c in token)

    # ── plumbing ───────────────────────────────────────────────────

    def _body(self) -> dict | None:
        length = int(self.headers.get('Content-Length') or 0)
        if length <= 0 or length > config.MAX_REQUEST_BYTES:
            self._send(413, {'ok': False, 'reason': 'bad_length'})
            return None
        try:
            payload = json.loads(self.rfile.read(length))
        except (json.JSONDecodeError, UnicodeDecodeError):
            self._send(400, {'ok': False, 'reason': 'invalid_json'})
            return None
        if not isinstance(payload, dict):
            self._send(400, {'ok': False, 'reason': 'invalid_json'})
            return None
        return payload

    def _send(self, status: int, body: dict) -> None:
        data = json.dumps(body).encode('utf-8')
        self.send_response(status)
        self.send_header('Content-Type', 'application/json')
        self.send_header('Content-Length', str(len(data)))
        self.end_headers()
        self.wfile.write(data)
