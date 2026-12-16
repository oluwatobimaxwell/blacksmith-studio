from __future__ import annotations

from dataclasses import dataclass
from typing import TYPE_CHECKING, Any, Protocol

from apps.ai.framework.models import AIModel
from apps.ai.framework.models.provider_resolver import DEFAULT_CHAT_PROVIDER
from apps.ai.framework.models.roles import ModelRoles

if TYPE_CHECKING:
    from apps.ai.framework.models.usage_scope import UsageScope
    from apps.ai.models import LLMUsageKind


@dataclass(frozen=True)
class RouterDecision:
    slug: str
    confidence: float
    reason: str
    input_tokens: int
    output_tokens: int


class RouterProvider(Protocol):
    @property
    def model(self) -> str: ...

    @property
    def vendor(self) -> str: ...

    def decide(
        self,
        *,
        prompt: str,
        valid_slugs: list[str],
        usage_scope: 'UsageScope | None' = None,
        usage_kind: 'LLMUsageKind | str | None' = None,
    ) -> RouterDecision: ...


_PICK_TOOL_NAME = 'pick_responder'

_SYSTEM_PROMPT = (
    'You are a router. Pick the single team member whose specialty '
    'best fits the request. Always call the `pick_responder` tool '
    'with your decision — no free-form replies.'
)


def default_router_model() -> AIModel:
    """Routing is a high-volume, low-stakes call: the active provider's
    fast model, whatever the user's plan. An unknown provider routes on
    the default one rather than 500 every multi-agent chat."""
    try:
        roles = ModelRoles()
    except KeyError:
        roles = ModelRoles(DEFAULT_CHAT_PROVIDER)
    return roles.model(ModelRoles.FAST)


class LLMRouterProvider:
    """Default `RouterProvider` — uses the cheap-fast model of the
    active `AI_PROVIDER` to pick a responder. Model is injectable so
    tests can stub it. Router model's `credit_weight=0` (where the
    catalog declares it) means routing folds into the parent chat
    charge — no double billing."""

    def __init__(self, *, ai_model: AIModel | None = None) -> None:
        self._ai_model = ai_model or default_router_model()

    @property
    def model(self) -> str:
        return self._ai_model.id

    @property
    def vendor(self) -> str:
        return self._ai_model.vendor

    def decide(
        self,
        *,
        prompt: str,
        valid_slugs: list[str],
        usage_scope: 'UsageScope | None' = None,
        usage_kind: 'LLMUsageKind | str | None' = None,
    ) -> RouterDecision:
        # The payer comes off the scope the caller already built. Without
        # it the decision was recorded and never charged — a call on
        # every routed turn, which is the last place a free one belongs.
        response = self._ai_model.generate(
            system=_SYSTEM_PROMPT,
            messages=[{'role': 'user', 'content': prompt}],
            tools=[_tool_spec(valid_slugs)],
            max_tokens=256,
            tool_choice={'type': 'tool', 'name': _PICK_TOOL_NAME},
            usage_scope=usage_scope,
            usage_kind=usage_kind,
            user=getattr(usage_scope, 'user', None),
            project=getattr(usage_scope, 'project', None),
        )
        slug, confidence, reason = _parse_tool_call(response.content_blocks)
        return RouterDecision(
            slug=slug,
            confidence=confidence,
            reason=reason,
            input_tokens=response.input_tokens,
            output_tokens=response.output_tokens,
        )


# Back-compat alias. Old name was Anthropic-specific; the class is now
# provider-agnostic but external imports of `HaikuRouterProvider` keep
# working until callers migrate.
HaikuRouterProvider = LLMRouterProvider


def _tool_spec(valid_slugs: list[str]) -> dict[str, Any]:
    return {
        'name': _PICK_TOOL_NAME,
        'description': 'Pick which team member should respond to the request.',
        'input_schema': {
            'type': 'object',
            'properties': {
                'slug': {
                    'type': 'string',
                    'enum': valid_slugs,
                    'description': (
                        'The slug of the chosen team member, or one of '
                        'the special exits when no specialist fits.'
                    ),
                },
                'confidence': {
                    'type': 'number',
                    'minimum': 0,
                    'maximum': 1,
                    'description': (
                        'How confident you are this is the right choice '
                        '(0 = guess, 1 = certain).'
                    ),
                },
                'reason': {
                    'type': 'string',
                    'description': (
                        'One short sentence explaining why this member '
                        'fits. Goes to internal logs only.'
                    ),
                },
            },
            'required': ['slug', 'confidence', 'reason'],
        },
    }


def _parse_tool_call(
    content_blocks: list[dict[str, Any]],
) -> tuple[str, float, str]:
    for block in content_blocks:
        if block.get('type') != 'tool_use':
            continue
        inp = block.get('input') or {}
        return (
            str(inp.get('slug') or ''),
            float(inp.get('confidence') or 0.0),
            str(inp.get('reason') or ''),
        )
    return '', 0.0, ''
