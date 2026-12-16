"""For `TaskViewSet` and `ProjectSessionViewSet`: answering a question the agent is waiting on inside its reply."""

from __future__ import annotations

from drf_spectacular.utils import extend_schema
from rest_framework.decorators import action
from rest_framework.exceptions import ValidationError
from rest_framework.request import Request
from rest_framework.response import Response

from apps.sprints.serializers.question_answer_input import QuestionAnswerInputSerializer
from apps.sprints.services.chats.chat_questions import ChatQuestions
from apps.sprints.services.exceptions import TaskMutationError
from apps.sprints.views.task_decision import TaskDecisionMixin


class TaskQuestionsMixin(TaskDecisionMixin):
    @extend_schema(request=QuestionAnswerInputSerializer, responses={202: None})
    @action(detail=True, methods=['post'], url_path=r'questions/(?P<question_id>[^/]+)/answer')
    def answer_question(self, request: Request, pk: str | None = None, question_id: str | None = None) -> Response:
        """The answer to the question `question_id`, the agent's `AskUserQuestion` call, or a skip."""
        data = QuestionAnswerInputSerializer(data=request.data)
        data.is_valid(raise_exception=True)
        try:
            ChatQuestions().answer(self._subject_to_decide(request), question_id or '', data.body())
        except TaskMutationError as exc:
            raise ValidationError({'detail': str(exc)}) from exc
        return Response(status=202)
