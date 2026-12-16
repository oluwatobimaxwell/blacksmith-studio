"""`LiveConnection` — the GitHub connection a person can actually be
acted for: one with a token in it."""

from __future__ import annotations


class LiveConnection:
    @staticmethod
    def of(user):
        """Rows with a blanked `access_token` are treated as "no
        connection" — same predicate `UserOAuthProvider._connection_for`
        and `ProjectGithubStatusService._oauth_layer` use. Without this
        guard, the OWNER's self-healed token silently broke every member's
        collaborator grant: `GithubClient('')` was accepted, GitHub 401'd,
        the `GithubClientError` was caught + warning-logged + swallowed
        (return False), so team members quietly couldn't push and nothing
        surfaced to anyone."""
        from apps.github.models import GithubConnection

        return GithubConnection.objects.filter(user=user).exclude(access_token='').first()
