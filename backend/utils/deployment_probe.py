"""`DeploymentProbe` — does the thing they built actually answer?

A build finishes when its product is deployed and reachable, so
something has to go and look. This is that, and it is deliberately
small: one request, one status code, no interpretation.

**It fetches a URL a stranger typed, from inside our network**, which
makes it an SSRF surface and is why most of the code here is refusals
rather than requests:

  - `https` only. A plaintext deployment is not one we will vouch for,
    and the scheme list is where `file://` and `gopher://` get in.
  - Every address the host resolves to has to be globally routable.
    That is what keeps `127.0.0.1`, `10.0.0.0/8`, `192.168.0.0/16`,
    `169.254.169.254` and every other way of spelling "our own
    infrastructure" out.
  - **And we then connect to the address we checked**, rather than
    letting the name be resolved a second time. Checking a name and
    then fetching it is two lookups, and a host whose DNS answers
    publicly the first time and `169.254.169.254` the second walks
    through the check untouched. That is DNS rebinding, and pinning
    the connection to the verified address is the only thing that
    stops it — the check and the connection have to be about the same
    machine.
  - Redirects are followed by hand, one hop at a time, re-checking the
    host each time. A public URL that 302s to the metadata service is
    the classic bypass, and `allow_redirects=True` walks straight into
    it.
  - A short timeout and no body. We want the status line; reading a
    stranger's response into memory is how a probe becomes a way to
    fill our disk.

What a 2xx proves is that *something* answered at that address. It is
not proof they built it, and the product says so rather than implying
otherwise — see `docs/blueprints/README.md`.
"""

from __future__ import annotations

import logging
from urllib.parse import urlparse

import requests

from utils.pinned_adapter import PinnedAdapter
from utils.probe_inspection import ProbeInspection
from utils.probe_result import ProbeResult
from utils.public_address import PublicAddress

logger = logging.getLogger(__name__)

__all__ = ['DeploymentProbe']

#: Long enough for a cold start on a free host, short enough that a
#: sweep of a hundred builds does not take an hour.
TIMEOUT_SECONDS = 8
MAX_REDIRECTS = 3
USER_AGENT = 'Blacksmith-Deployment-Probe/1.0 (+https://blacksmith.dev)'


class DeploymentProbe:
    def check(self, url: str) -> ProbeResult:
        target = url.strip()
        for _ in range(MAX_REDIRECTS + 1):
            inspected = self._inspect(target)
            if inspected.refusal is not None:
                return inspected.refusal
            try:
                response = self._fetch(target, inspected.ip)
            except requests.RequestException as exc:
                logger.info('deployment probe failed for %s — %s', target, exc)
                return ProbeResult(
                    ok=False,
                    status=None,
                    reason='Nothing answered at that address.',
                )

            status = response.status_code
            location = response.headers.get('Location', '')
            headers = {name.lower(): value for name, value in response.headers.items()}
            response.close()

            if status in (301, 302, 303, 307, 308):
                if not location:
                    return ProbeResult(
                        ok=False,
                        status=status,
                        reason='It redirected to nowhere.',
                    )
                target = requests.compat.urljoin(target, location)
                continue

            if 200 <= status < 300:
                return ProbeResult(ok=True, status=status, headers=headers)
            return ProbeResult(
                ok=False,
                status=status,
                reason=f'It answered {status} rather than a page.',
                headers=headers,
            )

        return ProbeResult(
            ok=False,
            status=None,
            reason='It redirected too many times.',
        )

    @staticmethod
    def _fetch(target: str, ip: str):
        """One hop, dialled at the address that was checked.

        A session per hop because the pin belongs to this address and
        this hop: a redirect is a different name, checked again, and
        reusing a pool keyed on the old one would quietly send the
        second request to the first machine.
        """
        with requests.Session() as session:
            session.mount('https://', PinnedAdapter(ip))
            return session.get(
                target,
                timeout=TIMEOUT_SECONDS,
                allow_redirects=False,
                stream=True,
                # Said outright: the connection is to the address, so left to itself it would say the address, and a
                # server hosting several sites answers that with its default page rather than this one.
                headers={'User-Agent': USER_AGENT, 'Host': urlparse(target).netloc.rsplit('@', 1)[-1]},
            )

    # ── refusals ───────────────────────────────────────────────────

    def _inspect(self, url: str) -> ProbeInspection:
        """Judge one hop, and say which address it may be dialled at."""
        parsed = urlparse(url)
        if parsed.scheme != 'https':
            return ProbeInspection.no(
                'The address has to start with https://.',
            )
        host = parsed.hostname or ''
        if not host:
            return ProbeInspection.no('That is not a web address.')

        ip = self._public_address(host)
        if ip is None:
            # Said vaguely on purpose: a probe that reports which
            # internal addresses answered is a port scanner.
            return ProbeInspection.no(
                'That address is not reachable from the internet.',
            )
        return ProbeInspection(ip=ip)

    @staticmethod
    def _public_address(host: str) -> str | None:
        """One address to dial, or `None` if the name is not safe (`PublicAddress`)."""
        return PublicAddress.of(host)
