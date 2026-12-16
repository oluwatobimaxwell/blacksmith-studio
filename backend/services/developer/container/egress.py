"""`EgressProxy` — the one way off a sandbox's network."""

from __future__ import annotations

__all__ = ['EgressProxy']


class EgressProxy:
    """The environment that sends a sandbox's traffic through the proxy.

    A sandbox's network has no route out. The proxy is on it and on the
    outside, and lets through the hosts it is told to, or any public one.
    `direct` is what is reached on the sandbox
    network itself, the git and model gates, and never through the proxy.

    Both spellings, because tools disagree on which they read.
    """

    @staticmethod
    def env(*, proxy: str, direct: str) -> dict[str, str]:
        if not proxy:
            return {}
        env = {}
        for name in ('HTTPS_PROXY', 'HTTP_PROXY'):
            env[name] = env[name.lower()] = proxy
        if direct:
            env['NO_PROXY'] = env['no_proxy'] = direct
        return env
