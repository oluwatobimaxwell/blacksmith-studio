"""`WorkContext` — what every piece of the developer's work shares."""

from __future__ import annotations

from typing import TYPE_CHECKING

from services.developer.claude_code.client import ClaudeCode
from services.developer.github.manager import GithubManager
from services.developer.sessions import AgentSession
from services.developer.spend import Spend
from services.developer.work.checkout import ProjectCheckout

if TYPE_CHECKING:
    from apps.projects.models import Project
    from apps.sprints.models import TaskRun
    from apps.users.models import CustomUser

__all__ = ['WorkContext']


class WorkContext:
    """The project, who the work is for, and the tools it is done with.

    Built once per developer and handed to each part of the work, so the
    GitHub manager (and the installation token it mints) and the checkout's
    "made current once" are shared rather than rebuilt by each part.

    `user` is who the work is on behalf of: given one, every GitHub call
    resolves that person's credential first; given none, it runs unattended
    under the App install.
    """

    def __init__(
        self,
        project: 'Project',
        *,
        user: 'CustomUser | None' = None,
        github: GithubManager | None = None,
        agent: ClaudeCode | None = None,
        checkout: ProjectCheckout | None = None,
        run: 'TaskRun | None' = None,
    ) -> None:
        self.project = project
        self.user = user
        #: The ticket's run the work is for, when it is one.
        self.run = run
        self.github = github or GithubManager(project, user=user)
        self.agent = agent or ClaudeCode()
        self.checkout = checkout or ProjectCheckout(project, self.github)

    def spend(self, kind: str) -> Spend:
        """Who pays for the next run, and under what heading.

        The project's organisation pays: the ledger derives it from
        `project.organization`. `user` is attribution only, and is nobody on
        the unattended paths.
        """
        return Spend.on(self.project, user=self.user, kind=kind, run=self.run)

    @property
    def session(self) -> AgentSession | None:
        """The session the run's teammate keeps on the ticket, or None off
        a ticket's run."""
        return AgentSession.for_run(self.run)
