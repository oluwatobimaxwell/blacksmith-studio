"""A read from GitHub, answered as the studio's pages expect: what came back, or why not with a `code`."""

from __future__ import annotations

from typing import Any, Callable

from rest_framework.response import Response

from apps.github.services.task_branch_service import GithubNotConfigured
from clients.github import GithubClientError, GithubNotFoundError

__all__ = ['github_read']


def github_read(read: Callable[[], Any], answer: Callable[[Any], Any]) -> Response:
    """`answer(read())`, or the reason GitHub did not give it: not set up (400), not there (404), or not reachable (502)."""
    try:
        return Response(answer(read()))
    except GithubNotConfigured as exc:
        return Response({'detail': exc.said, 'code': 'no_github'}, status=400)
    except GithubNotFoundError as exc:
        return Response({'detail': exc.message, 'code': 'not_found'}, status=404)
    except GithubClientError as exc:
        return Response({'detail': exc.message, 'code': 'github_error'}, status=502)
