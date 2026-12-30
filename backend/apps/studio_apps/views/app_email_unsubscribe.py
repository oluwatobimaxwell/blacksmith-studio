"""`/api/apps/email/unsubscribe/<token>/`: the link at the foot of every app email. Opened, it asks; confirmed, or
sent by a mail app's own Unsubscribe button (RFC 8058, a POST), it stops the workspace's apps emailing the address."""

from __future__ import annotations

from django.http import HttpResponse
from django.shortcuts import render
from django.utils.decorators import method_decorator
from django.views import View
from django.views.decorators.csrf import csrf_exempt

from apps.studio_apps.services.app_email_unsubscribe import AppEmailUnsubscribe

__all__ = ['AppEmailUnsubscribeView']


# A mail app's one-click POST brings no CSRF token; the signed link is what makes it the reader's.
@method_decorator(csrf_exempt, name='dispatch')
class AppEmailUnsubscribeView(View):
    PAGE = 'studio_apps/app_email_unsubscribe.html'

    def get(self, request, token: str) -> HttpResponse:
        return self._page(request, token, unsubscribe=False)

    def post(self, request, token: str) -> HttpResponse:
        return self._page(request, token, unsubscribe=True)

    def _page(self, request, token: str, *, unsubscribe: bool) -> HttpResponse:
        named = AppEmailUnsubscribe().read(token)
        if named is None:
            return render(request, self.PAGE, {'address': None}, status=404)
        if unsubscribe:
            AppEmailUnsubscribe().unsubscribe(*named)
        return render(request, self.PAGE, {'address': named[1], 'is_done': unsubscribe})
