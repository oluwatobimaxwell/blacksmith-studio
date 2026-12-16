"""`SessionGithub` — the repository a ticket's chat session points `gh` at."""

from __future__ import annotations

from services.developer.claude_code.github_access import GithubAccess

__all__ = ['SessionGithub']


class SessionGithub:
    """The project's repository, whenever it has one, and whether or not the
    ticket owner has connected GitHub yet. It is the project's, not theirs, and
    is fixed when the session starts, so a session started before they connect
    still has it once they do. `gh` signs in as them on every run with a token
    it fetches (`AgentTools.github_token`), or says to reconnect."""

    @staticmethod
    def for_project(project) -> GithubAccess | None:
        """The project's repository, for a session about the project rather than one ticket."""
        repo = project.repo_full_name
        return GithubAccess(repo=repo) if repo else None
