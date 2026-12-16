"""`BranchState` — where a sandbox's tree stands against its branch on GitHub."""

from __future__ import annotations

from dataclasses import asdict, dataclass
from typing import Any

__all__ = ['BRANCH_STATE', 'BranchState']

#: Called as `sh -c BRANCH_STATE <tree> <gate url> <branch> <graph dir> <git flags...>`. Fetches the branch from the
#: gate into `origin/<branch>` with the flags given (none when the url is empty: what is known is counted again), then
#: one line: HEAD, the files not committed bar the code graph's, the commits only here and only on GitHub (`-` when
#: GitHub has no such branch), whether the fetch answered, and the branch the tree is on (`-` when detached). Optional
#: locks off, so `git status` does not hold the index while the agent is using it.
BRANCH_STATE = (
    'cd "$0" || exit 2; u=$1; n=$2; g=$3; shift 3; f=0; export GIT_OPTIONAL_LOCKS=0; '
    'if [ -n "$u" ]; then git "$@" fetch --no-tags --quiet "$u" "+refs/heads/$n:refs/remotes/origin/$n" 2>/dev/null; '
    'f=$?; fi; '
    'h=$(git rev-parse HEAD); '
    'd=$(git status --porcelain -- . ":(exclude)$g" | wc -l | tr -d " "); '
    'r="refs/remotes/origin/$n"; '
    'if git rev-parse -q --verify "$r" >/dev/null; '
    'then c=$(git rev-list --left-right --count "HEAD...$r" | tr "\\t" " "); '
    'else c="- -"; fi; '
    'o=$(git symbolic-ref -q --short HEAD || echo -); '
    'echo "$h $d $c $f $o"'
)


@dataclass(frozen=True)
class BranchState:
    head: str
    #: Files changed or added in the tree and not committed.
    uncommitted: int
    #: Commits the tree has that GitHub's branch does not.
    ahead: int
    #: Commits GitHub's branch has that the tree does not.
    behind: int
    #: Whether GitHub has the branch at all.
    on_github: bool
    #: Whether GitHub answered just now; when not, the counts are against the branch as last fetched.
    fetched: bool
    #: Whether the tree is on the ticket's branch. A sandbox fresh from a rebuild sits on the default branch until a
    #: session carries the ticket's branch on, and its counts say nothing about the ticket's work.
    on_branch: bool

    @classmethod
    def from_output(cls, output: str, branch: str) -> 'BranchState | None':
        """The state, or None for output that is not the one line `BRANCH_STATE` prints."""
        parts = output.strip().split()
        if len(parts) != 6 or not parts[1].isdigit():
            return None
        head, uncommitted, ahead, behind, fetch, on = parts
        on_github = ahead.isdigit() and behind.isdigit()
        return cls(
            head=head,
            uncommitted=int(uncommitted),
            ahead=int(ahead) if on_github else 0,
            behind=int(behind) if on_github else 0,
            on_github=on_github,
            # A branch GitHub does not have fails the fetch too, and says nothing about whether GitHub answered.
            fetched=fetch == '0' or not on_github,
            on_branch=on == branch,
        )

    def as_dict(self) -> dict[str, Any]:
        return asdict(self)
