"""An installed app's model calls through Studio's AI gateway: Studio's model answers as the person, the workspace pays,
and the usage record names the app."""

from __future__ import annotations

from unittest import mock

from apps.ai.framework.models.providers.base import ProviderResponse
from apps.ai.framework.models.usage import TokenLedger
from apps.ai.framework.models.usage_scope import UsageScope
from apps.ai.models import LLMUsage, LLMUsageKind
from apps.billing.exceptions import QuotaCheckResult, QuotaExceeded
from apps.studio_apps.__tests__._app_api_test_case import AppApiTestCase
from apps.studio_apps.models import AppAuditAction, AppAuditEntry

ASKED = {
    'system': 'Plan the quarter.',
    'messages': [{'role': 'user', 'content': 'What comes first?'}],
    'max_tokens': 300,
}
ANSWERED = ProviderResponse(
    content_blocks=[{'type': 'text', 'text': 'Start with the login page.'}],
    stop_reason='end_turn',
    input_tokens=40,
    output_tokens=12,
)


class AppAiGatewayTests(AppApiTestCase):
    def _model(self, **generated):
        model = mock.Mock()
        model.generate = mock.Mock(**generated)
        roles = mock.patch('apps.studio_apps.services.app_ai_gateway.ModelRoles')
        self.addCleanup(roles.stop)
        roles.start().return_value.model.return_value = model
        return model

    def test_should_answer_with_studios_model_as_the_person_naming_the_app(self) -> None:
        model = self._model(return_value=ANSWERED)

        answer = self._api('post', 'ai/messages/', self._token(), ASKED)

        self.assertEqual(answer.status_code, 200, answer.data)
        self.assertEqual(
            answer.data,
            {'text': 'Start with the login page.', 'stop_reason': 'end_turn', 'input_tokens': 40, 'output_tokens': 12},
        )
        called = model.generate.call_args.kwargs
        self.assertEqual((called['system'], called['tools'], called['max_tokens']), ('Plan the quarter.', [], 300))
        self.assertEqual((called['user'], called['project']), (self.member, self.project))
        self.assertEqual(called['usage_kind'], LLMUsageKind.APP_CALL)
        self.assertFalse(called['reasoning'])
        entry = AppAuditEntry.objects.get(action=AppAuditAction.AI_CALL)
        self.assertEqual(
            (entry.target, entry.outcome, entry.details, entry.user),
            ('POST ai/messages/', 'done', {'input_tokens': 40, 'output_tokens': 12}, self.member),
        )
        scope = called['usage_scope']
        self.assertEqual((scope.app_installation, scope.app_version), (self.installation, self.installation.version))
        self.assertEqual(scope.organization, self.installation.organization)

    def test_should_record_the_app_its_version_and_installation_on_the_usage(self) -> None:
        scope = UsageScope(
            user=self.member,
            project=self.project,
            app_installation=self.installation,
            app_version=self.installation.version,
        )

        row = TokenLedger().record(
            scope=scope, kind=LLMUsageKind.APP_CALL, provider='anthropic', model='m', input_tokens=1, output_tokens=1
        )
        chat = TokenLedger().record(
            scope=UsageScope(user=self.member, project=self.project),
            kind=LLMUsageKind.AGENT_TURN,
            provider='anthropic',
            model='m',
            input_tokens=1,
            output_tokens=1,
        )

        row = LLMUsage.objects.get(pk=row.pk)
        self.assertEqual(
            (row.app_id, row.app_version_id, row.app_installation_id),
            (self.installation.app_id, self.installation.version_id, self.installation.pk),
        )
        self.assertEqual((chat.app_id, chat.app_version_id, chat.app_installation_id), (None, None, None))

    def test_should_refuse_as_a_chat_does_when_the_workspace_is_out_of_credits(self) -> None:
        result = QuotaCheckResult(
            allowed=False, metric='ai_credits', current=10, limit=10, plan_slug='trial', has_topup_option=True
        )
        self._model(side_effect=QuotaExceeded(result))

        answer = self._api('post', 'ai/messages/', self._token(), ASKED)

        self.assertEqual((answer.status_code, answer.data['code']), (402, 'quota_exceeded'))

    def test_should_say_what_to_fix_in_a_call_that_does_not_take_turns(self) -> None:
        model = self._model(return_value=ANSWERED)
        turns = [{'role': 'user', 'content': 'a'}, {'role': 'user', 'content': 'b'}]

        answer = self._api('post', 'ai/messages/', self._token(), {'messages': turns})
        empty = self._api('post', 'ai/messages/', self._token(), {'messages': []})

        self.assertEqual((answer.status_code, empty.status_code), (400, 400))
        self.assertIn('take turns', str(answer.data['messages']))
        model.generate.assert_not_called()

    def test_should_refuse_without_a_token(self) -> None:
        self.assertEqual(self._api('post', 'ai/messages/', 'not-a-token', ASKED).status_code, 401)
