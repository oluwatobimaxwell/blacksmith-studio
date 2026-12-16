from __future__ import annotations

from collections.abc import Iterable

__all__ = ['Shell']


class Shell:
    """Dockerfile pieces more than one stage writes."""

    #: A lockfile when the repository has one, a resolve when it does not,
    #: and a resolve when `npm ci` refuses the lockfile it has. The Vue
    #: template's lockfile (blacksmith-cli 0.1.24) is one `npm install`
    #: writes and `npm ci` then rejects, over an optional peer of
    #: `@nuxt/kit`, and a preview that never builds helps nobody.
    NPM_INSTALL = 'if [ -f package-lock.json ]; then npm ci || npm install; else npm install; fi'

    #: The build's proxy, handed to Java. The JVM reads no `HTTPS_PROXY`,
    #: only its own properties, so without this a Gradle build behind the
    #: proxy cannot fetch a single dependency. `JAVA_TOOL_OPTIONS` rather
    #: than `GRADLE_OPTS` because every JVM reads it, Gradle's daemon too.
    JVM_PROXY = (
        'proxy="${HTTPS_PROXY:-${https_proxy:-}}"; '
        'if [ -n "$proxy" ]; then '
        'address="${proxy#*://}"; address="${address%%/*}"; '
        'host="${address%:*}"; port="${address##*:}"; '
        'export JAVA_TOOL_OPTIONS="-Dhttps.proxyHost=$host -Dhttps.proxyPort=$port '
        '-Dhttp.proxyHost=$host -Dhttp.proxyPort=$port"; '
        'fi'
    )

    @staticmethod
    def arg_lines(names: Iterable[str]) -> str:
        """`ARG` lines, so build steps can read these build arguments."""
        return ''.join(f'ARG {name}\n' for name in sorted(names))
