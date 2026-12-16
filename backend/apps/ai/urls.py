"""URL routing for the AI module.

Conversations and the agent registry go through `DefaultRouter`.
The nested messages collection is hand-routed because `POST` there is
an RPC, not a resource create.
"""

from django.urls import include, path
from rest_framework.routers import DefaultRouter

from apps.ai.views.agent import AgentViewSet
from apps.ai.views.canvas import MessageCanvasView
from apps.ai.views.canvas_attachment import CanvasAttachmentViewSet
from apps.ai.views.conversation import ConversationViewSet
from apps.ai.views.message import MessageCollectionView, MessageDetailView
from apps.ai.views.teammate import TeammatesView

router = DefaultRouter()
router.register('agents', AgentViewSet, basename='agent')
router.register(
    'canvas-attachments',
    CanvasAttachmentViewSet,
    basename='canvas-attachment',
)
router.register('conversations', ConversationViewSet, basename='conversation')

urlpatterns = [
    path('', include(router.urls)),
    path('teammates/', TeammatesView.as_view(), name='ai-teammates'),
    path(
        'conversations/<uuid:conversation_id>/messages/',
        MessageCollectionView.as_view(),
        name='ai-conversation-messages',
    ),
    path(
        'conversations/<uuid:conversation_id>/messages/<uuid:message_id>/',
        MessageDetailView.as_view(),
        name='ai-conversation-message-detail',
    ),
    path(
        'canvases/<uuid:canvas_id>/',
        MessageCanvasView.as_view(),
        name='ai-canvas-detail',
    ),
]
