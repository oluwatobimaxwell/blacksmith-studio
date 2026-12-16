"""`MergeNote` — what a run is told after its base was merged into its branch."""

from __future__ import annotations

__all__ = ['MergeNote']


class MergeNote:
    @staticmethod
    def render(conflicts: list[str]) -> str:
        """For the prompt: what the merge left for the agent."""
        if not conflicts:
            return '## The merge\n\nThe base merged in cleanly: nothing is in conflict. Check that the change still works with it.'
        files = '\n'.join(f'- `{path}`' for path in conflicts)
        return (
            '## The merge\n\nThe base is merged into the branch, and these files are left in conflict, '
            f'with conflict markers in them. Resolve every one, and leave no marker behind:\n{files}'
        )
