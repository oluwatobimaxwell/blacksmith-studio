"""HTTP routing for the preview host.

Requests whose Host is a preview hostname come from the edge and go to
the waker. Everything else is the backend's API and needs the token.
"""
from __future__ import annotations

import json
import logging
import re
from contextlib import closing
from http.server import BaseHTTPRequestHandler
from typing import Any, Callable
from urllib.parse import parse_qs, urlparse

from services.preview_host.server.builds import Builds
from services.preview_host.server.config import config
from services.preview_host.server.daemon import DockerClient
from services.preview_host.server.environments import EnvironmentFollow, Environments
from services.preview_host.server.errors import HostError
from services.preview_host.server.releases import Releases
from services.preview_host.server.waker import Waker
from services.preview_host.server.api.build_request import BuildRequest
from services.preview_host.server.api.release_request import ReleaseRequest
from services.preview_host.server.api.request_hostname import RequestHostname

logger = logging.getLogger(__name__)

__all__ = ['PreviewHostHandler']

REF = r'(?P<ref>[A-Za-z0-9_-]{1,64})'
RELEASE = r'(?P<release>[A-Za-z0-9_-]{1,64})'


class PreviewHostHandler(BaseHTTPRequestHandler):
    server_version = 'blacksmith-preview-host/1'
    MAX_FOLLOW_SECONDS = 120
    docker = DockerClient()
    _environments = Environments(docker)
    _follow = EnvironmentFollow(docker, _environments)
    _builds = Builds(docker)
    _releases = Releases(docker)
    _waker = Waker(docker)

    def log_message(self, fmt: str, *args: Any) -> None:
        level = logging.DEBUG if self.path == '/health' else logging.INFO
        logger.log(level, '%s %s', self.address_string(), fmt % args)

    def do_GET(self) -> None:  # noqa: N802
        self._dispatch('GET')

    def do_POST(self) -> None:  # noqa: N802
        self._dispatch('POST')

    def do_PUT(self) -> None:  # noqa: N802
        self._dispatch('PUT')

    def do_DELETE(self) -> None:  # noqa: N802
        self._dispatch('DELETE')

    def _routes(self) -> list[tuple[str, str, Callable[..., dict]]]:
        return [
            ('GET', r'/environments', self._list),
            ('GET', r'/database-sizes', self._database_sizes),
            ('PUT', rf'/environments/{REF}', self._ensure),
            ('DELETE', rf'/environments/{REF}', self._remove),
            ('POST', rf'/environments/{REF}/sleep', self._sleep),
            ('POST', rf'/environments/{REF}/wake', self._wake),
            ('PUT', rf'/environments/{REF}/hold', self._hold),
            ('GET', rf'/environments/{REF}/logs', self._logs),
            ('GET', rf'/environments/{REF}/services', self._services),
            ('POST', rf'/environments/{REF}/builds', self._build),
            ('GET', rf'/environments/{REF}/builds/{RELEASE}', self._build_status),
            ('POST', rf'/environments/{REF}/releases', self._release),
        ]

    def _dispatch(self, method: str) -> None:
        url = urlparse(self.path)
        if config.owns_hostname(self.headers.get('Host', '')):
            status, page = self._waker.visit(self.headers.get('Host', ''))
            self._send_html(status, page)
            return
        if url.path == '/health':
            self._send(200, {'ok': True})
            return
        if not self._allowed():
            return
        followed = re.fullmatch(rf'/environments/{REF}/follow', url.path)
        if method == 'GET' and followed:
            self._stream_follow(followed['ref'], parse_qs(url.query))
            return
        for verb, pattern, action in self._routes():
            match = re.fullmatch(pattern, url.path)
            if verb == method and match:
                self._run(action, match.groupdict(), parse_qs(url.query), method)
                return
        self._send(404, {'ok': False, 'reason': 'not_found'})

    def _run(self, action: Callable[..., dict], params: dict, query: dict, method: str) -> None:
        body: dict = {}
        if method in ('POST', 'PUT'):
            parsed = self._body()
            if parsed is None:
                return
            body = parsed
        try:
            self._send(200, {'ok': True, **action(body=body, query=query, **params)})
        except HostError as exc:
            self._send(exc.status, {'ok': False, 'reason': exc.reason, 'logs': exc.logs})
        except Exception as exc:
            logger.exception('preview host: %s %s failed', method, self.path)
            self._send(502, {'ok': False, 'reason': HostError.from_exception(exc).reason})

    def _list(self, **_: Any) -> dict:
        return {'environments': self._environments.list()}

    def _database_sizes(self, **_: Any) -> dict:
        return {'sizes': self._environments.database_sizes()}

    def _ensure(self, *, ref: str, body: dict, **_: Any) -> dict:
        hostname = RequestHostname.parse(body)
        addons = body.get('addons') or {}
        if not isinstance(addons, dict):
            raise HostError('bad addons', 400)
        return self._environments.ensure(ref, hostname, addons)

    def _remove(self, *, ref: str, **_: Any) -> dict:
        self._environments.remove(ref)
        return {}

    def _sleep(self, *, ref: str, **_: Any) -> dict:
        self._environments.sleep(ref)
        return {}

    def _hold(self, *, ref: str, body: dict, **_: Any) -> dict:
        held = body.get('held')
        if not isinstance(held, bool):
            raise HostError('held must be true or false', 400)
        self._environments.hold(ref, held)
        return {'held': held}

    def _wake(self, *, ref: str, **_: Any) -> dict:
        return {'started': self._environments.wake(ref)}

    def _services(self, *, ref: str, **_: Any) -> dict:
        return {'services': self._environments.services(ref)}

    def _logs(self, *, ref: str, query: dict, **_: Any) -> dict:
        service = (query.get('service') or [''])[0]
        tail = self._number((query.get('tail') or ['200'])[0], 200, 2000)
        return {'output': self._environments.logs(ref, service, tail)}

    def _stream_follow(self, ref: str, query: dict) -> None:
        """NDJSON, a line each, flushed as it comes, until the follow ends or the reader goes away."""
        seconds = self._number((query.get('seconds') or ['60'])[0], 60, self.MAX_FOLLOW_SECONDS)
        self.close_connection = True
        self.send_response(200)
        self.send_header('Content-Type', 'application/x-ndjson')
        self.send_header('Cache-Control', 'no-store')
        self.send_header('Connection', 'close')
        self.end_headers()
        try:
            with closing(self._follow.stream(ref, seconds)) as items:
                for item in items:
                    self.wfile.write(json.dumps(item).encode('utf-8') + b'\n')
                    self.wfile.flush()
        except (BrokenPipeError, ConnectionResetError):
            return
        except Exception:
            logger.exception('preview host: following %s failed', ref)

    def _build(self, *, ref: str, body: dict, **_: Any) -> dict:
        return self._builds.start(BuildRequest.parse(ref, body)).describe(0)

    def _build_status(self, *, ref: str, release: str, query: dict, **_: Any) -> dict:
        since = self._number((query.get('since') or ['0'])[0], 0, 10**9)
        return self._builds.get(ref, release).describe(since)

    def _release(self, *, ref: str, body: dict, **_: Any) -> dict:
        request = ReleaseRequest.parse(body)
        return self._releases.roll(ref, request.release, request.hostname, request.services, request.resources)

    @staticmethod
    def _number(raw: str, default: int, ceiling: int) -> int:
        try:
            return max(0, min(int(raw), ceiling))
        except ValueError:
            return default

    def _allowed(self) -> bool:
        if not config.auth_token:
            self._send(503, {'ok': False, 'reason': 'not_configured'})
            return False
        if self.headers.get('Authorization', '') != f'Bearer {config.auth_token}':
            self._send(401, {'ok': False, 'reason': 'unauthorized'})
            return False
        return True

    def _body(self) -> dict | None:
        length = int(self.headers.get('Content-Length') or 0)
        if length <= 0:
            return {}
        if length > config.max_request_bytes:
            self._send(413, {'ok': False, 'reason': 'bad_length'})
            return None
        try:
            payload = json.loads(self.rfile.read(length))
        except (json.JSONDecodeError, UnicodeDecodeError):
            payload = None
        if not isinstance(payload, dict):
            self._send(400, {'ok': False, 'reason': 'invalid_json'})
            return None
        return payload

    def _send(self, status: int, body: dict) -> None:
        self._write(status, 'application/json', json.dumps(body).encode('utf-8'))

    def _send_html(self, status: int, page: str) -> None:
        self._write(status, 'text/html; charset=utf-8', page.encode('utf-8'))

    def _write(self, status: int, content_type: str, data: bytes) -> None:
        self.send_response(status)
        self.send_header('Content-Type', content_type)
        self.send_header('Content-Length', str(len(data)))
        self.send_header('Cache-Control', 'no-store')
        self.end_headers()
        self.wfile.write(data)
