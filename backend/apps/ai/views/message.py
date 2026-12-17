"""Views for the `Message` resource — scoped to a conversation.

`GET` uses `ListModelMixin` so the global pagination class kicks in
automatically (page-number pagination, `PAGE_SIZE=20` from settings).
`POST` is hand-written because it's an RPC — sending a turn and getting
the agent's reply back — not a vanilla resource create.
"""

from __future__ import annotations

import logging

from drf_spectacular.utils import extend_schema
from rest_framework import status
from rest_framework.exceptions import (
    APIException,
    NotFound,
    PermissionDenied,
    ValidationError,
)
from rest_framework.generics import GenericAPIView
from rest_framework.mixins import ListModelMixin
from rest_framework.parsers import FormParser, JSONParser, MultiPartParser
from rest_framework.permissions import IsAuthenticated
from rest_framework.request import Request
from rest_framework.response import Response

from apps.billing.exceptions import BILLING_REFUSALS
from utils.exceptions import classify_upstream_error, upstream_failure

from apps.ai.filters import MessageFilter
from apps.ai.framework.models.providers.base import ProviderUnavailableError
from apps.ai.framework.runner import TokenBudgetExceeded
from apps.ai.models import Message
from apps.ai.serializers import (
    EditMessageInputSerializer,
    MessageSerializer,
    RetryMessageInputSerializer,
    SendMessageInputSerializer,
)
from apps.ai.services.agent_service import AgentService
from apps.ai.services.conversation_clear_service import ConversationClearService
from apps.ai.services.exceptions import (
    AgentNotInConversation,
    ChannelClosed,
    ConversationAccessDenied,
    ConversationClearForbidden,
    DirectMessageNotAllowed,
    MessageEditForbidden,
    MessageEditWindowClosed,
    MessageNotEditable,
    MessageNotFound,
    NoAgentToRespond,
    RunNotResumable,
)
from apps.ai.services.message_view import MessageView

logger = logging.getLogger(__name__)


class AIProviderUnavailable(APIException):
    """503 wrapper for upstream LLM overload / timeout failures.

    The user message has already been persisted by the runner; the
    serializer's `_collapse_consecutive_same_role` pass means a
    retry won't poison the next call."""

    status_code = status.HTTP_503_SERVICE_UNAVAILABLE
    default_detail = (
        'The AI service is temporarily overloaded. Please try again '
        'in a moment.'
    )
    default_code = 'ai_provider_unavailable'


class ConversationTooLarge(APIException):
    """413 wrapper for the per-turn token-budget guard. Fires when the
    conversation history (or a single huge attachment) would push a
    single LLM call past the per-turn input cap, or when the run has
    hit the lifetime runaway ceiling."""

    status_code = status.HTTP_413_REQUEST_ENTITY_TOO_LARGE
    default_detail = (
        'This conversation is too long for a single turn. Trim '
        'attachments or start a fresh channel to keep going.'
    )
    default_code = 'conversation_too_large'


def run_agent_turn(run, *, context: str, agent_field: str = 'detail'):
    """Run an agent turn, mapping every way it can fail onto the right
    status. Shared by send and retry so a new upstream failure mode
    only has to be classified in one place."""
    try:
        return run()
    except (ConversationAccessDenied, MessageNotFound) as exc:
        raise NotFound(exc.said)
    except (ChannelClosed, DirectMessageNotAllowed) as exc:
        raise ValidationError({'detail': exc.said})
    except (MessageEditForbidden, RunNotResumable) as exc:
        raise PermissionDenied(exc.said)
    except (AgentNotInConversation, NoAgentToRespond) as exc:
        raise ValidationError({agent_field: str(exc)})
    except ProviderUnavailableError as exc:
        # Upstream LLM is overloaded / down after retries. The user
        # message is already saved; retrying resumes from it.
        logger.warning('the AI provider did not answer', exc_info=True)
        raise AIProviderUnavailable(detail=classify_upstream_error(exc))
    except TokenBudgetExceeded as exc:
        # Conversation grew past the per-turn input cap (or the run hit
        # the runaway ceiling). Give the FE a clear 413 so it can
        # surface "start a new channel" rather than a generic 500.
        raise ConversationTooLarge(detail=exc.said)
    except BILLING_REFUSALS:
        # Out of credits / feature-not-in-plan / past-due. These render
        # as the structured 402 the FE already handles (top-up / upgrade
        # CTA) via custom_exception_handler — must NOT be swallowed into
        # the generic 502 below.
        raise
    except Exception as exc:
        # Anything else — a malformed provider request
        # (`anthropic.BadRequestError`), a runner bug — must not escape
        # as a raw 500 / Django debug page. `upstream_failure` logs the
        # real cause under a reference id and hands the client a
        # classified, safe message carrying that id.
        raise upstream_failure(exc, context=context)


class MessageCollectionView(ListModelMixin, GenericAPIView):
    """
    GET  /api/ai/conversations/<id>/messages/ — paginated list of the
                                                conversation's messages
                                                (newest first).
    POST /api/ai/conversations/<id>/messages/ — send a user message and
                                                receive the final
                                                assistant message.
    """

    serializer_class = MessageSerializer
    permission_classes = [IsAuthenticated]
    parser_classes = [MultiPartParser, FormParser, JSONParser]
    service = AgentService()
    filterset_class = MessageFilter

    def get_queryset(self):
        # Anonymous schema generation (drf-spectacular) hits this without
        # a real user — return an empty queryset.
        if getattr(self, 'swagger_fake_view', False):
            return Message.objects.none()
        try:
            return self.service.list_messages(
                user=self.request.user,
                conversation_id=self.kwargs['conversation_id'],
            )
        except ConversationAccessDenied as exc:
            raise NotFound(exc.said)

    @extend_schema(responses={200: MessageSerializer(many=True)})
    def get(self, request: Request, *args, **kwargs) -> Response:
        return self.list(request, *args, **kwargs)

    @extend_schema(
        request=SendMessageInputSerializer,
        responses={201: MessageSerializer},
    )
    def post(self, request: Request, conversation_id: str) -> Response:
        input_ser = SendMessageInputSerializer(data=request.data)
        input_ser.is_valid(raise_exception=True)
        message = run_agent_turn(
            lambda: self.service.send_message(
                user=request.user,
                conversation_id=conversation_id,
                content=input_ser.validated_data['content'],
                target_agent_slug=(
                    input_ser.validated_data.get('target_agent_slug') or None
                ),
                attachments=input_ser.validated_data.get('attachments') or [],
                on_user_message=MessageView(input_ser.validated_data['view']).keep,
            ),
            context=f'agent run, conversation {conversation_id}',
            agent_field='target_agent_slug',
        )
        return Response(
            MessageSerializer(message, context={'request': request}).data,
            status=status.HTTP_201_CREATED,
        )

    @extend_schema(
        request=None,
        responses={204: None},
        # Named explicitly: the default derived id collides with the
        # detail route's unsend, and losing the coin toss would rename
        # *that* operation in the generated client instead of this one.
        operation_id='ai_conversations_messages_clear',
        description=(
            'Clear the conversation\'s history. Deletes every message '
            'and attachment, which also empties what the agent replays '
            'as context, and resets each agent run. Irreversible. '
            'Channels are restricted to the project owner and to an '
            'overseeing academy\'s owners, admins, and instructors; a '
            'DM can be cleared by either side, for both of them.'
        ),
    )
    def delete(self, request: Request, conversation_id: str) -> Response:
        # Built per request: the service holds a `Capabilities` whose
        # cache is request-scoped by design. A class attribute would
        # keep authorisation answers for the life of the worker, so a
        # revoked instructor would stay authorised until redeploy.
        from utils.capabilities import Capabilities

        try:
            ConversationClearService(
                capabilities=Capabilities(request),
            ).clear(user=request.user, conversation_id=conversation_id)
        except ConversationAccessDenied as exc:
            raise NotFound(exc.said)
        except ConversationClearForbidden as exc:
            raise PermissionDenied(exc.said)
        return Response(status=status.HTTP_204_NO_CONTENT)


class MessageDetailView(GenericAPIView):
    """
    POST   /api/ai/conversations/<id>/messages/<message_id>/ — retry an
                                    agent turn that never produced a reply.
    PATCH  /api/ai/conversations/<id>/messages/<message_id>/ — edit the
                                    text of your own message (human DM only).
    DELETE /api/ai/conversations/<id>/messages/<message_id>/ — unsend your
                                    own message (soft-delete → tombstone).

    PATCH and DELETE are scoped to person-to-person DMs; the service
    rejects any attempt to manage an agent turn or someone else's
    message. POST is the opposite — it only makes sense where there IS
    an agent to answer.
    """

    serializer_class = MessageSerializer
    permission_classes = [IsAuthenticated]
    service = AgentService()

    @extend_schema(
        request=RetryMessageInputSerializer,
        responses={201: MessageSerializer},
        operation_id='ai_conversations_messages_retry',
        description=(
            'Re-run the agent against a message that never got a reply, '
            'usually because the turn failed after the message was '
            'saved. Resumes the saved message rather than sending a new '
            'one, so retrying never duplicates it in the thread. Pass '
            '`content` to rewrite the text before retrying.'
        ),
    )
    def post(
        self, request: Request, conversation_id: str, message_id: str,
    ) -> Response:
        input_ser = RetryMessageInputSerializer(data=request.data)
        input_ser.is_valid(raise_exception=True)
        message = run_agent_turn(
            lambda: self.service.retry_message(
                user=request.user,
                conversation_id=conversation_id,
                message_id=message_id,
                content=input_ser.validated_data.get('content') or None,
            ),
            context=f'agent retry, conversation {conversation_id}',
        )
        return Response(
            MessageSerializer(message, context={'request': request}).data,
            status=status.HTTP_201_CREATED,
        )

    @extend_schema(
        request=EditMessageInputSerializer,
        responses={200: MessageSerializer},
    )
    def patch(
        self, request: Request, conversation_id: str, message_id: str,
    ) -> Response:
        input_ser = EditMessageInputSerializer(data=request.data)
        input_ser.is_valid(raise_exception=True)
        try:
            message = self.service.edit_human_message(
                user=request.user,
                conversation_id=conversation_id,
                message_id=message_id,
                content=input_ser.validated_data['content'],
            )
        except (ConversationAccessDenied, MessageNotFound) as exc:
            raise NotFound(exc.said)
        except MessageEditForbidden as exc:
            raise PermissionDenied(exc.said)
        except (
            MessageNotEditable,
            MessageEditWindowClosed,
            DirectMessageNotAllowed,
        ) as exc:
            raise ValidationError({'detail': exc.said})
        return Response(
            MessageSerializer(message, context={'request': request}).data,
            status=status.HTTP_200_OK,
        )

    @extend_schema(responses={200: MessageSerializer})
    def delete(
        self, request: Request, conversation_id: str, message_id: str,
    ) -> Response:
        try:
            message = self.service.unsend_human_message(
                user=request.user,
                conversation_id=conversation_id,
                message_id=message_id,
            )
        except (ConversationAccessDenied, MessageNotFound) as exc:
            raise NotFound(exc.said)
        except MessageEditForbidden as exc:
            raise PermissionDenied(exc.said)
        except (
            MessageNotEditable,
            MessageEditWindowClosed,
            DirectMessageNotAllowed,
        ) as exc:
            raise ValidationError({'detail': exc.said})
        # Return the tombstoned row (content already blanked by the
        # serializer) so the FE can reconcile without a refetch.
        return Response(
            MessageSerializer(message, context={'request': request}).data,
            status=status.HTTP_200_OK,
        )
