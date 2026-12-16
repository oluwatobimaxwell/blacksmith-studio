"""`GithubTokenView` — the developer's GitHub token for the session's `gh`, reached with its git grant's token; renewed
when `?renew=1` says GitHub refused the last one. Plain words back, for `gh`'s wrapper to read."""

from __future__ import annotations

from django.http import HttpRequest, HttpResponse
from django.utils.decorators import method_decorator
from django.views import View
from django.views.decorators.csrf import csrf_exempt

from apps.sandboxes.services.agent_tools import AgentToolContext, SessionGithubToken

__all__ = ['GithubTokenView']


@method_decorator(csrf_exempt, name='dispatch')
class GithubTokenView(View):
    def get(self, request: HttpRequest, token: str) -> HttpResponse:
        context = AgentToolContext.for_token(token)
        text, status = (
            SessionGithubToken(context).answer(renew=request.GET.get('renew') == '1') if context else ('No such grant.', 404)
        )
        return HttpResponse(text.rstrip('\n') + '\n', status=status, content_type='text/plain; charset=utf-8')
