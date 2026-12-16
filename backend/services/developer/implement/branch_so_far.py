"""`BranchSoFar` — what a branch already holds, told to the agent picking it up.

An engineer going back to their own branch starts from what is on it:
they read their commits and the diff, and carry on. An agent handed the
ticket again, with none of that, starts over, and its change is written
against work it never looked at. Handed only the names of the files, it
opens each one to learn what it did.
"""

from __future__ import annotations

from textwrap import dedent
from typing import Protocol

from services.developer.implement.diff_digest import DiffDigest

__all__ = ['BranchSoFar']

#: Enough to see the shape of the work without the list becoming the prompt.
MAX_FILES = 40


class BranchHistory(Protocol):
    """A tree on the branch: the landing tree, or the sandbox's own."""

    def commits_since(self, base: str) -> list[str]: ...

    def files_since(self, base: str) -> list[str]: ...

    def patch_since(self, base: str) -> str: ...


class BranchSoFar:
    @classmethod
    def note(cls, repo: BranchHistory, base: str) -> str:
        """A section for the prompt, or '' when the branch holds nothing yet."""
        commits = repo.commits_since(base)
        files = repo.files_since(base)
        if not commits and not files:
            return ''
        return cls.render(commits, files, DiffDigest.of(repo.patch_since(base)))

    @classmethod
    def render(cls, commits: list[str], files: list[str], digest: DiffDigest = DiffDigest()) -> str:
        return dedent(
            f"""
            ## Where the branch stands

            This ticket has been worked on before, on this branch, and
            the working tree is that work as it was last pushed. Pick
            it up the way an engineer picks up their own branch: start
            from the change below, keep what works, and finish what is
            missing. Do not start over, and do not rewrite a file from
            nothing that already does its job. The diff shows what the
            branch changed; open a file for what it does not show, such
            as the code around a change or what else uses it. If what is
            here is not this ticket's work, do not build on it: leave it
            as it is, and say so in your summary so the ticket's owner
            can link the ticket to a branch of its own.

            Commits already on the branch, newest first:
            {{commits}}

            {{change}}
            """,
        ).strip().format(
            commits='\n'.join(f'- {subject}' for subject in commits) or '- (none yet: the change is uncommitted)',
            change=cls._change(files, digest),
        )

    @staticmethod
    def _change(files: list[str], digest: DiffDigest) -> str:
        """The diff when there is one to show, the file names when there is not."""
        if not digest.shown:
            shown = files[:MAX_FILES]
            more = f'\n- … and {len(files) - MAX_FILES} more' if len(files) > MAX_FILES else ''
            return 'Files the branch has changed so far:\n' + '\n'.join(f'- `{path}`' for path in shown) + more
        left = ''.join(
            f'\n- `{path}` ({lines} lines of diff): open it if the work needs it'
            for path, lines in digest.left_out
        )
        return (
            "The branch's change so far, against where it started:\n\n"
            f'```diff\n{digest.shown}```'
            + (f'\n\nLeft out of the diff for its size:{left}' if left else '')
        )
