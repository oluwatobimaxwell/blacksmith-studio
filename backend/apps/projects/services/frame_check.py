"""`FrameCheck` — whether a site lets the team app show it in a frame.

Design review shows a project's test environment in an iframe, and many sites forbid it with `X-Frame-Options` or
CSP `frame-ancestors`. The browser will not tell the page why a frame stayed blank, so the server asks the site and
reads its headers. A site it cannot reach (a dev server, a private staging) is `unknown`: the frame just tries.
"""

from __future__ import annotations

import hashlib
from typing import Mapping
from urllib.parse import urlparse

from django.core.cache import cache

from utils.instance import InstanceValues

from apps.projects.services.frame_verdict import FrameVerdict

__all__ = ['FrameCheck']


class FrameCheck:
    CACHE_SECONDS = 600

    def verdict(self, url: str) -> FrameVerdict:
        if not url:
            return FrameVerdict.UNKNOWN
        key = f'frame-check:{hashlib.sha256(url.encode()).hexdigest()}'
        cached = cache.get(key)
        if cached:
            return FrameVerdict(cached)
        from utils.deployment_probe import DeploymentProbe

        result = DeploymentProbe().check(url)
        verdict = FrameVerdict.UNKNOWN if result.status is None else self.judge(result.headers, InstanceValues.address('TEAM_APP_URL'))
        cache.set(key, verdict.value, self.CACHE_SECONDS)
        return verdict

    @classmethod
    def judge(cls, headers: Mapping[str, str], origin: str) -> FrameVerdict:
        """CSP `frame-ancestors` decides when present, as browsers do; else `X-Frame-Options`. `ALLOW-FROM` is
        ignored by today's browsers, so it allows."""
        ancestors = cls._frame_ancestors(headers.get('content-security-policy', ''))
        if ancestors:
            allowed = all(cls._any_matches(sources, origin) for sources in ancestors)
            return FrameVerdict.ALLOWED if allowed else FrameVerdict.REFUSED
        options = headers.get('x-frame-options', '').strip().lower()
        if options in ('deny', 'sameorigin'):
            return FrameVerdict.REFUSED
        return FrameVerdict.ALLOWED

    @staticmethod
    def _frame_ancestors(header: str) -> list[list[str]]:
        """The source list of each policy's `frame-ancestors`; a header can carry several policies, and all apply."""
        lists = []
        for policy in header.split(','):
            for directive in policy.split(';'):
                parts = directive.split()
                if parts and parts[0].lower() == 'frame-ancestors':
                    lists.append([part.lower() for part in parts[1:]])
        return lists

    @classmethod
    def _any_matches(cls, sources: list[str], origin: str) -> bool:
        return any(cls._matches(source, origin) for source in sources)

    @staticmethod
    def _matches(source: str, origin: str) -> bool:
        ours = urlparse(origin.lower())
        if source == '*':
            return True
        if source.startswith("'"):
            # 'none' allows nobody, and 'self' only the site itself, never us.
            return False
        if source.endswith(':') and '/' not in source:
            return source[:-1] == ours.scheme
        parsed = urlparse(source if '://' in source else f'{ours.scheme}://{source}')
        if '://' in source and parsed.scheme != ours.scheme:
            return False
        host = parsed.hostname or ''
        if host.startswith('*.'):
            host_ok = (ours.hostname or '').endswith(host[1:])
        else:
            host_ok = host == ours.hostname
        port = parsed.netloc.rsplit(':', 1)[1] if parsed.netloc.count(':') == 1 else ''
        port_ok = port in ('', '*') or port == str(ours.port or '')
        return host_ok and port_ok
