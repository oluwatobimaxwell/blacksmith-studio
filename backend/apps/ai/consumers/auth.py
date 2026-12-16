from __future__ import annotations

import logging
from urllib.parse import parse_qs

from rest_framework_simplejwt.tokens import AccessToken

from apps.users.models import CustomUser

from apps.ai.models import Call

logger = logging.getLogger('apps.ai.voice')


async def authenticate_from_scope(scope) -> CustomUser | None:
    qs = parse_qs(scope['query_string'].decode())
    token = qs.get('token', [''])[0]
    if not token:
        return None
    try:
        access = AccessToken(token)
        user_id = access['user_id']
    except Exception:
        logger.info('voice-call WS rejected: invalid JWT')
        return None
    try:
        return await CustomUser.objects.aget(id=user_id)
    except CustomUser.DoesNotExist:
        return None


async def get_owned_call(call_id: str, user: CustomUser) -> Call | None:
    try:
        # Eager-load `conversation` too: the session passes
        # `call.conversation` into the realtime bridge from the async
        # consumer, and a lazy FK fetch from async context blows up
        # with SynchronousOnlyOperation. `project` is already eager
        # for the same reason, and so is the thread's project, which
        # decides the tools a call on a thread is offered.
        return await Call.objects.select_related(
            'project', 'conversation', 'conversation__project',
        ).aget(
            id=call_id, user=user,
        )
    except Call.DoesNotExist:
        return None
