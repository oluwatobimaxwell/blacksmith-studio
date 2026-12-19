"""`AppAiGateway`: an installed app's model call, made by Studio for it, so apps never hold model keys."""

from __future__ import annotations

from apps.ai.framework.models.roles import ModelRoles
from apps.ai.framework.models.usage_scope import UsageScope
from apps.ai.models import LLMUsageKind
from apps.ai.utils.content_blocks import text_from_blocks
from apps.studio_apps.services.app_ai_answer import AppAiAnswer
from apps.studio_apps.tokens.app_caller import AppCaller

__all__ = ['AppAiGateway']


class AppAiGateway:
    """Studio's chat model answers, as the person the app acts for, in their project: the workspace pays in credits,
    and the usage record names the app, its version and its installation. Out of credits, the call is refused as a
    chat turn would be (`QuotaExceeded`). Reasoning is off: the app's `max_tokens` is its budget for the answer, and
    a reasoning model would spend it thinking and return no text."""

    def __init__(self, caller: AppCaller) -> None:
        self._caller = caller

    def ask(self, *, system: str, messages: list[dict[str, str]], max_tokens: int) -> AppAiAnswer:
        caller = self._caller
        installation = caller.installation
        response = (
            ModelRoles()
            .model(ModelRoles.CHAT)
            .generate(
                system=system,
                messages=messages,
                tools=[],
                max_tokens=max_tokens,
                user=caller.user,
                project=caller.project,
                usage_scope=UsageScope(
                    user=caller.user,
                    project=caller.project,
                    organization=installation.organization,
                    app_installation=installation,
                    app_version=installation.version,
                ),
                usage_kind=LLMUsageKind.APP_CALL,
                reasoning=False,
            )
        )
        return AppAiAnswer(
            text=text_from_blocks(response.content_blocks),
            stop_reason=response.stop_reason,
            input_tokens=response.input_tokens,
            output_tokens=response.output_tokens,
        )
