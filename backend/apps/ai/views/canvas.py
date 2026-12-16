"""Read-only view for `MessageCanvas`.

Retrieve-only on purpose, and hand-routed rather than registered on the
router so no list route exists at all — canvases are produced by an
agent through the `render_canvas` tool, never posted by a client, never
edited, and "every document I can reach" is not a query anyone needs.

Reachable two ways: through the message's conversation participants —
the same rule `AgentService._fetch_conversation_for_user` applies — or
through a sprint or task the canvas has been attached to, scoped by the
same `ProjectAccess.member_q` the sprint and task views use. A view
filed against a sprint belongs to that sprint's record, and a member who
was never in the thread should still be able to open it. Anyone with
neither route gets 404 rather than 403: whether the id exists is itself
not theirs to learn.

The body comes back as a JSON string, always. It is deliberately never
served as `text/html`: a document response would give the canvas a real
origin, and every guarantee the client sandbox makes depends on it not
having one.
"""

from __future__ import annotations

from drf_spectacular.utils import extend_schema
from rest_framework.generics import RetrieveAPIView
from rest_framework.permissions import IsAuthenticated
from rest_framework.request import Request
from rest_framework.response import Response

from apps.ai.models import MessageCanvas
from apps.ai.serializers import MessageCanvasSerializer


@extend_schema(
    summary='Retrieve an agent-authored canvas',
    description=(
        'Returns the self-contained HTML document for one canvas. The '
        'client renders it inside a sandboxed, opaque-origin iframe; it '
        'is never served as a document.'
    ),
    responses={200: MessageCanvasSerializer},
)
class MessageCanvasView(RetrieveAPIView):
    serializer_class = MessageCanvasSerializer
    permission_classes = [IsAuthenticated]
    lookup_url_kwarg = 'canvas_id'

    def get_queryset(self):
        if getattr(self, 'swagger_fake_view', False):
            return MessageCanvas.objects.none()
        # Where it was said, or where it was filed — see
        # `MessageCanvasQuerySet.readable_by`, which is the one place
        # that rule lives.
        return MessageCanvas.objects.readable_by(self.request.user)

    def retrieve(self, request: Request, *args, **kwargs) -> Response:
        response = super().retrieve(request, *args, **kwargs)
        # The body is markup. Make certain no intermediary decides to
        # sniff it into a document.
        response['X-Content-Type-Options'] = 'nosniff'
        return response
