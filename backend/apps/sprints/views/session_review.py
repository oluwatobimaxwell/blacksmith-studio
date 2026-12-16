"""Asking the reviewer to review a codebase chat's pull request: `POST /project-sessions/<id>/request-review/`."""

from __future__ import annotations

from drf_spectacular.utils import extend_schema
from rest_framework.decorators import action
from rest_framework.exceptions import ValidationError
from rest_framework.request import Request
from rest_framework.response import Response

from apps.sprints.services.chats.chat_review import ChatReview


class SessionReviewMixin:
    """For `ProjectSessionViewSet`. From the pull request's card, whichever of the chat's tickets it carries: queued, or
    refused in words."""

    @extend_schema(request=None, responses={202: None})
    @action(detail=True, methods=['post'], url_path='request-review', pagination_class=None, filter_backends=[])
    def request_review(self, request: Request, pk: str | None = None) -> Response:
        refusal = ChatReview.again(self.get_object())
        if refusal:
            raise ValidationError({'detail': refusal})
        return Response(status=202)
