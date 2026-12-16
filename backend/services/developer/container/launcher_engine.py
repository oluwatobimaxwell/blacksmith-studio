"""`LauncherEngine` — containers, asked for rather than started.

The production engine. `DockerEngine` needs the Docker socket, which
makes every code path in the process holding it root-equivalent on the
host; this one holds a URL and a token instead, and a small service
with one shape of request holds the socket.

What that changes above this file: nothing. Same five methods, same
`ContainerHandle` back, and `AgentSandbox` cannot tell which it has.
That was the point of writing `ContainerEngine` down before there was
a second implementation of it.

What it changes below: the caller stops deciding what a container is.
It names a role and a row; the launcher chooses the image, the
resources, the network and the credential. So a worker that is
compromised cannot ask for a different image, cannot ask for more
memory than the node can spare, and never holds the model credential
at all.
"""

from __future__ import annotations

import base64
import json
import logging
import os
import urllib.error
import urllib.request

from services.developer.container.engine import ContainerEngine
from services.developer.container.errors import AtCapacity, ContainerError
from services.developer.container.handle import ContainerHandle
from services.developer.container.ref import ID_LABEL, ROLE_LABEL
from services.developer.container.spec import ContainerSpec
from services.developer.container.stats import ContainerStats

__all__ = ['LauncherEngine']

logger = logging.getLogger(__name__)

URL_VAR = 'AGENT_LAUNCHER_URL'
TOKEN_VAR = 'LAUNCHER_TOKEN'

#: Creating one may pull an image. Everything else answers quickly or
#: not at all.
CREATE_TIMEOUT_SECONDS = 300
QUICK_TIMEOUT_SECONDS = 30
#: An exec can be a clone of a whole repository.
EXEC_TIMEOUT_SECONDS = 660
#: Moving a volume to the bucket or back: a few GB on a slow link.
TRANSFER_TIMEOUT_SECONDS = 2 * 3600
#: Installing a toolchain: a JDK on a slow link, after any install ahead of it.
INSTALL_TIMEOUT_SECONDS = 3600


class LauncherEngine(ContainerEngine):
    moves_disks = True

    def __init__(self, *, url: str = '', token: str = '') -> None:
        self._url = (url or os.environ.get(URL_VAR, '')).rstrip('/')
        self._token = token or os.environ.get(TOKEN_VAR, '')

    # ── the interface ──────────────────────────────────────────────

    def create(self, spec: ContainerSpec) -> ContainerHandle:
        made = self._post(
            '/containers',
            {
                # The row, not a name. What that becomes is the
                # launcher's to decide.
                'ref': dict(spec.labels).get(ID_LABEL, spec.name),
                'role': self.role_for(spec),
                # Opaque to the launcher, which only hands it to the
                # container: it decides nothing about what runs there.
                'token': spec.sidecar_token,
            },
            CREATE_TIMEOUT_SECONDS,
        )
        return ContainerHandle(
            id=made['id'], name=made['name'], endpoint=made['endpoint'],
        )

    def run_in(
        self,
        handle: ContainerHandle,
        argv: list[str],
        *,
        timeout: int = EXEC_TIMEOUT_SECONDS,
    ) -> tuple[int, str]:
        answer = self._post(
            f'/containers/{handle.id}/exec', {'argv': argv}, timeout,
        )
        return int(answer.get('code', 1)), str(answer.get('output', ''))

    def capacity(self) -> tuple[int, int]:
        """How many sandboxes run and how many may: the launcher counts them
        through Docker, so an answer means its token and Docker both work."""
        answer = self._get('/capacity')
        return int(answer.get('running', 0)), int(answer.get('limit', 0))

    def logs(self, handle: ContainerHandle, *, tail: int = 50) -> str:
        try:
            return str(self._get(
                f'/containers/{handle.id}/logs?tail={tail}',
            ).get('output', ''))
        except ContainerError:
            # Logs are what you read when something already went
            # wrong. Failing to get them must not replace the reason.
            return ''

    def stats(self, handle: ContainerHandle) -> ContainerStats:
        answer = self._get(f'/containers/{handle.id}/stats')
        return ContainerStats.from_docker(answer.get('stats') or {}, cpus=float(answer.get('cpus') or 0))

    def find(self, label: str, value: str) -> list[ContainerHandle]:
        # Failure propagates. An empty list means "nothing is
        # running", and that is not what a launcher we could not
        # reach has told us.
        answer = self._get(f'/containers?label={label}&value={value}')
        return [
            ContainerHandle(
                id=one['id'], name=one['name'],
                labels=tuple((one.get('labels') or {}).items()),
                is_outdated=bool(one.get('outdated')),
            )
            for one in answer.get('containers', [])
        ]

    def disks(self, *, sized: bool = True) -> dict[str, int]:
        # Failure propagates, as `find`'s does.
        route = '/volumes' if sized else '/volumes?sized=0'
        return {str(one['ref']): int(one['bytes']) for one in self._get(route).get('volumes', [])}

    def archive_disk(self, ref_id: str, *, part_urls: list[str], key: bytes, part_bytes: int) -> list[str]:
        made = self._post(
            f'/volumes/{ref_id}/archive', {'parts': part_urls, 'part_bytes': part_bytes, 'key': base64.b64encode(key).decode('ascii')},
            TRANSFER_TIMEOUT_SECONDS,
        )
        return [str(etag) for etag in made.get('parts', [])]

    def install_toolchains(self, specs: list[str]) -> list[str]:
        made = self._post('/toolchains', {'tools': specs}, INSTALL_TIMEOUT_SECONDS)
        return [str(spec) for spec in made.get('installed', [])]

    def restore_disk(self, ref_id: str, *, url: str, key: bytes) -> None:
        self._post(
            f'/volumes/{ref_id}/restore', {'url': url, 'key': base64.b64encode(key).decode('ascii')},
            TRANSFER_TIMEOUT_SECONDS,
        )

    def remove_disk(self, ref_id: str) -> None:
        try:
            self._request('DELETE', f'/volumes/{ref_id}', None, QUICK_TIMEOUT_SECONDS)
        except ContainerError as exc:
            logger.warning('launcher: could not remove the volume of %s — %s', ref_id, exc)

    def remove(self, handle: ContainerHandle) -> None:
        try:
            self._request('DELETE', f'/containers/{handle.id}', None,
                          QUICK_TIMEOUT_SECONDS)
        except ContainerError as exc:
            # Reported and swallowed, as the other engine does. This
            # runs in a `finally`, and the sweeper collects whatever
            # it misses.
            logger.warning(
                'launcher: could not remove %s — %s', handle.name, exc,
            )

    # ── pure ───────────────────────────────────────────────────────

    @staticmethod
    def role_for(spec: ContainerSpec) -> str:
        """Which kind of container this is, in the launcher's
        vocabulary.

        Read off the spec's role label, the agent when it has none: the
        launcher refuses a role it does not know, so this stays a small
        closed set rather than a string that reaches a daemon.
        """
        return dict(spec.labels).get(ROLE_LABEL, 'agent')

    # ── the effect boundary ────────────────────────────────────────

    def _get(self, route: str) -> dict:
        return self._request('GET', route, None, QUICK_TIMEOUT_SECONDS)

    def _post(self, route: str, body: dict, timeout: int) -> dict:
        return self._request('POST', route, body, timeout)

    def _request(
        self, method: str, route: str, body: dict | None, timeout: int,
    ) -> dict:
        if not self._url:
            raise ContainerError(f'{URL_VAR} is not set')
        request = urllib.request.Request(
            url=f'{self._url}{route}',
            data=json.dumps(body).encode('utf-8') if body else None,
            method=method,
            headers={
                'Content-Type': 'application/json',
                'Authorization': f'Bearer {self._token}',
            },
        )
        try:
            with urllib.request.urlopen(request, timeout=timeout) as answer:
                payload = json.loads(answer.read() or b'{}')
        except urllib.error.HTTPError as exc:
            reason = self._reason_of(exc)
            if reason == 'at_capacity':
                # Not a fault: the node is full and the work is still
                # entirely possible in a minute.
                raise AtCapacity(
                    'the node has no room for another sandbox',
                ) from exc
            raise ContainerError(self._refusal(exc, reason)) from exc
        except urllib.error.URLError as exc:
            raise ContainerError(
                f'launcher unreachable at {self._url}: {exc.reason}',
            ) from exc
        except (json.JSONDecodeError, ValueError) as exc:
            raise ContainerError('launcher returned invalid JSON') from exc

        if not payload.get('ok'):
            raise ContainerError(str(payload.get('reason') or 'refused'))
        return payload

    @staticmethod
    def _reason_of(exc: urllib.error.HTTPError) -> str:
        """The launcher's own short code. Read once, because the body
        of an `HTTPError` can only be read once."""
        try:
            parsed = json.loads(exc.read() or b'{}')
        except Exception:
            return ''
        return str(parsed.get('reason') or '') if isinstance(parsed, dict) else ''

    @staticmethod
    def _refusal(exc: urllib.error.HTTPError, reason: str = '') -> str:
        """What the launcher said, not what HTTP called it. Its reason
        is the half worth reading."""
        return f'launcher refused ({exc.code}): {reason or exc.reason}'
