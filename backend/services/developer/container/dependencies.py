"""`Dependencies` — what installs a tree's dependencies, read off its lockfiles.

For a project's base: the commands a developer would run first, so a box
starting from the base has them installed. Only lockfiles a project commits,
and only to the depth a repository with a frontend and a backend side by side
puts them. Each command is fixed here; a tree chooses which run, and where.
"""

from __future__ import annotations

__all__ = ['Dependencies']

#: A lockfile, and what installs from it in its folder.
COMMANDS = {
    'pnpm-lock.yaml': 'pnpm install --frozen-lockfile',
    'yarn.lock': 'yarn install --frozen-lockfile',
    'package-lock.json': 'npm ci --no-audit --no-fund',
    'requirements.txt': 'python -m venv .venv && .venv/bin/pip install -q -r requirements.txt',
    'gradlew': './gradlew --no-daemon -q testClasses',
    'mvnw': './mvnw -q -B dependency:go-offline',
}

#: Lockfiles that exclude each other in one folder, in the order they are
#: preferred: one package manager per family per folder.
FAMILIES = (('pnpm-lock.yaml', 'yarn.lock', 'package-lock.json'), ('gradlew', 'mvnw'), ('requirements.txt',))

#: Folders a command above makes that a repository may not ignore, so a later
#: `git add --all` cannot commit them. Written to `.git/info/exclude`, which
#: is the tree's own and never pushed.
EXCLUDED = ('node_modules/', '.venv/')

#: Lists the lockfiles, two folders deep, never inside what installing made.
FIND = (
    'cd "$0" && find . -maxdepth 3 \\( -name node_modules -o -name .venv -o -name .git \\) -prune -o '
    + '-type f \\( ' + ' -o '.join(f'-name {name}' for name in COMMANDS) + ' \\) -print'
)


class Dependencies:
    @staticmethod
    def steps(listing: str) -> list[tuple[str, str]]:
        """Each folder, relative to the tree, with the command to run there,
        from `FIND`'s answer."""
        found: dict[str, set[str]] = {}
        for line in listing.splitlines():
            path = line.strip().removeprefix('./')
            if not path:
                continue
            folder, _, name = path.rpartition('/')
            found.setdefault(folder or '.', set()).add(name)
        steps = []
        for folder, names in sorted(found.items()):
            for family in FAMILIES:
                chosen = next((name for name in family if name in names), None)
                if chosen:
                    steps.append((folder, COMMANDS[chosen]))
        return steps
