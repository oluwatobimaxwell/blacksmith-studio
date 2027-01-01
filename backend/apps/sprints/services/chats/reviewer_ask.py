"""`ReviewerAsk` — what the reviewer is asked when it reviews a ticket's pull request in the ticket's chat: the ticket to
judge the change against, the branch to read it on, and the studio's `code-review` skill to review it by, ending in
`post_review`,
whose verdict moves the ticket on or back."""

from __future__ import annotations

from apps.sprints.models import Task

__all__ = ['ReviewerAsk']


class ReviewerAsk:
    NO_CHANGES = 'Do not change any code yourself, and commit nothing.'
    #: The studio's skill by its full name: the bare `code-review` is Claude Code's own, which reviews another change.
    SKILL = 'blacksmith:code-review'

    def __init__(self, task: Task) -> None:
        self._task = task

    def text(self) -> str:
        return f'{self.what()}\n\n{self.how()}\n\n{self.NO_CHANGES}'

    def what(self) -> str:
        task = self._task
        return (
            f'Review pull request #{task.github_pr_number} of the ticket {task.code}: {task.title}, as its reviewer. '
            f'Read the ticket and its spec with `read_task` ({task.pk}) first: the change is judged against what the '
            'ticket was meant to deliver.'
        )

    def how(self) -> str:
        return (
            f'{self._where()} Then review it by the `{self.SKILL}` skill{self._given()}, and call `post_review` once '
            'with the summary and the findings: it approves the pull request with none and requests changes with any, '
            'and that verdict moves the ticket on, or back to its teammate with the findings.'
        )

    def _given(self) -> str:
        """What the skill is handed to review: the pushed change, or nothing, and it reviews this branch."""
        return f', giving it `{self._range()}` to review' if self._range() else ''

    def _range(self) -> str:
        pr = self._task.linked_pull_request()
        if pr is None or not pr.head_branch:
            return ''
        return f'origin/{pr.base_ref or "main"}...origin/{pr.head_branch}'

    def _where(self) -> str:
        pr = self._task.linked_pull_request()
        if pr is None or not pr.head_branch:
            return "Read the pull request's pushed change, against the branch it will merge into."
        head, base = pr.head_branch, pr.base_ref or 'main'
        return (
            'Read the change as it is pushed, without checking out any branch or touching the working tree: other '
            f'work may be in it. Run `git fetch origin {head} {base}`, then read `git diff {self._range()}`, and the '
            f'code around it with `git show origin/{head}:<path>`.'
        )
