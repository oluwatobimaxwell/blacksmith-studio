"""`PreviewHostClient` — the preview node, asked over HTTP.

The host holds the Docker socket on its node; this holds a URL and a
token. See `services/preview_host`.
"""

from __future__ import annotations

import json
import urllib.error
import urllib.request
from typing import Any, Iterator

from apps.previews.services.errors import PreviewHostBusy, PreviewHostError
from apps.previews.services.preview_config import PreviewConfig
from apps.previews.services.recipes import BuildPlan

__all__ = ['PreviewHostClient']


class PreviewHostClient:
    QUICK_SECONDS = 30
    #: A release waits for the new containers to report healthy.
    RELEASE_SECONDS = 330
    #: A follow says it is alive every 15 seconds; this long without a word, it is gone.
    FOLLOW_QUIET_SECONDS = 40

    def __init__(self, config: PreviewConfig | None = None) -> None:
        config = config or PreviewConfig.load()
        self._url = config.host_url
        self._token = config.host_token

    def ensure(self, ref: str, *, hostname: str, addons: dict[str, dict]) -> dict:
        return self._request('PUT', f'/environments/{ref}', {'hostname': hostname, 'addons': addons})

    def build(self, ref: str, *, release: str, source_url: str, plan: BuildPlan, resources: dict | None = None) -> dict:
        return self._request('POST', f'/environments/{ref}/builds', {
            'release': release,
            'source_url': source_url,
            'files': plan.files,
            'dockerfile': plan.dockerfile,
            'targets': list(plan.targets),
            'target_labels': {service.target: service.label for service in plan.services},
            'build_args': plan.build_args,
            'resources': resources or {},
        })

    def build_status(self, ref: str, release: str, *, since: int) -> dict:
        return self._request('GET', f'/environments/{ref}/builds/{release}?since={since}')

    def release(self, ref: str, *, release: str, hostname: str, services: list[dict], resources: dict | None = None) -> dict:
        return self._request(
            'POST', f'/environments/{ref}/releases',
            {'release': release, 'hostname': hostname, 'services': services, 'resources': resources or {}},
            timeout=self.RELEASE_SECONDS,
        )

    def database_sizes(self) -> dict[str, int]:
        """Each environment's database volume in bytes, by ref."""
        return self._request('GET', '/database-sizes').get('sizes') or {}

    def hold(self, ref: str, held: bool) -> None:
        self._request('PUT', f'/environments/{ref}/hold', {'held': held})

    def sleep(self, ref: str) -> None:
        self._request('POST', f'/environments/{ref}/sleep', {})

    def remove(self, ref: str) -> None:
        self._request('DELETE', f'/environments/{ref}')

    def services(self, ref: str) -> list[dict]:
        return list(self._request('GET', f'/environments/{ref}/services').get('services') or [])

    def environments(self) -> list[dict]:
        return list(self._request('GET', '/environments').get('environments') or [])

    def logs(self, ref: str, *, service: str, tail: int = 200) -> str:
        return str(self._request('GET', f'/environments/{ref}/logs?service={service}&tail={tail}').get('output') or '')

    def follow(self, ref: str, *, seconds: int) -> Iterator[dict]:
        """What the environment prints and each change to its containers, as the host streams them, for `seconds`."""
        request = self._prepared('GET', f'/environments/{ref}/follow?seconds={seconds}', None)
        try:
            with urllib.request.urlopen(request, timeout=self.FOLLOW_QUIET_SECONDS) as answer:
                for raw in answer:
                    if raw.strip():
                        yield json.loads(raw)
        except urllib.error.HTTPError as exc:
            raise self._refusal(exc) from exc
        except (urllib.error.URLError, TimeoutError, OSError) as exc:
            raise PreviewHostError(f'preview host unreachable at {self._url}: {exc}') from exc
        except ValueError as exc:
            raise PreviewHostError('preview host returned invalid JSON') from exc

    def _request(self, method: str, route: str, body: dict | None = None, *, timeout: int = QUICK_SECONDS) -> dict:
        request = self._prepared(method, route, body)
        try:
            with urllib.request.urlopen(request, timeout=timeout) as answer:
                payload = json.loads(answer.read() or b'{}')
        except urllib.error.HTTPError as exc:
            raise self._refusal(exc) from exc
        except (urllib.error.URLError, TimeoutError, OSError) as exc:
            raise PreviewHostError(f'preview host unreachable at {self._url}: {exc}') from exc
        except ValueError as exc:
            raise PreviewHostError('preview host returned invalid JSON') from exc
        if not payload.get('ok'):
            raise PreviewHostError(str(payload.get('reason') or 'refused'), logs=str(payload.get('logs') or ''))
        return payload

    def _prepared(self, method: str, route: str, body: dict | None) -> urllib.request.Request:
        if not self._url:
            raise PreviewHostError('PREVIEW_HOST_URL is not set')
        return urllib.request.Request(
            url=f'{self._url}{route}',
            data=json.dumps(body).encode('utf-8') if body is not None else None,
            method=method,
            headers={'Content-Type': 'application/json', 'Authorization': f'Bearer {self._token}'},
        )

    @staticmethod
    def _refusal(exc: urllib.error.HTTPError) -> PreviewHostError:
        try:
            parsed: Any = json.loads(exc.read() or b'{}')
        except ValueError:
            parsed = {}
        parsed = parsed if isinstance(parsed, dict) else {}
        reason = str(parsed.get('reason') or exc.reason)
        logs = str(parsed.get('logs') or '')
        if reason in PreviewHostBusy.REASONS:
            return PreviewHostBusy(reason, status=exc.code)
        return PreviewHostError(reason, status=exc.code, logs=logs)
