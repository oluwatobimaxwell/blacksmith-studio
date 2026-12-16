"""`Toolchains` — reading what mise says a tree needs."""

from __future__ import annotations

import json

__all__ = ['JAVA_DEFAULT', 'Toolchains']


#: Run in the tree: Java 21 as mise's default, below anything the
#: repository pins, when it holds a Java build. Only then, as a JDK is
#: about 200 MB. Never over a default already there.
JAVA_DEFAULT = (
    'cd "$0" && [ ! -e ~/.config/mise/config.toml ]'
    ' && [ -n "$(find . -maxdepth 3 \\( -name node_modules -o -name .venv -o -name .git \\) -prune -o -type f'
    ' \\( -name gradlew -o -name mvnw -o -name build.gradle -o -name build.gradle.kts -o -name pom.xml \\) -print)" ]'
    ' && mkdir -p ~/.config/mise && printf \'[tools]\\njava = "21"\\n\' > ~/.config/mise/config.toml'
)


class Toolchains:
    @staticmethod
    def specs(listing: str) -> list[str]:
        """`name@version` for each tool in `mise ls --json`'s answer, at the
        version it resolved to. Nothing when the answer is not one."""
        try:
            tools = json.loads(listing or '{}')
        except ValueError:
            return []
        if not isinstance(tools, dict):
            return []
        return [
            f'{name}@{entry["version"]}'
            for name, entries in tools.items() if isinstance(entries, list)
            for entry in entries if isinstance(entry, dict) and entry.get('version')
        ]
