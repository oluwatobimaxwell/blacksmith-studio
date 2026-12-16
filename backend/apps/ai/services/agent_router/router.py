from __future__ import annotations

import logging
import random

from apps.ai.framework.models.usage import TokenLedger
from apps.ai.models import LLMUsageKind
from apps.ai.services.agent_router.decision import RoutingDecision, RoutingVia
from apps.ai.services.agent_router.mentions import parse_mentions
from apps.ai.services.agent_router.name_match import match_by_name
from apps.billing.exceptions import QuotaExceeded

from apps.ai.services.agent_router.provider import LLMRouterProvider, RouterProvider
from apps.ai.services.agent_router.request import RoutingRequest

logger = logging.getLogger(__name__)


class AgentRouter:
    def __init__(
        self,
        *,
        provider: RouterProvider | None = None,
        ledger: TokenLedger | None = None,
        rng: random.Random | None = None,
        usage_kind: LLMUsageKind | str = LLMUsageKind.CHANNEL_ROUTER,
    ) -> None:
        # `ledger` is recorded against the model via `generate(usage_scope=...)`;
        # the default `LLMRouterProvider` resolves the active provider's
        # cheap-fast model at construction time, so the ledger threads
        # through `usage_scope` rather than the construction path.
        self._provider = provider or LLMRouterProvider()
        self._ledger = ledger
        self._rng = rng or random.Random()
        self._usage_kind = usage_kind

    def route(self, request: RoutingRequest) -> RoutingDecision:
        candidate_slugs = [c.slug for c in request.candidates]
        candidate_set = {s.lower() for s in candidate_slugs}

        if request.explicit_target:
            target = request.explicit_target.lower()
            if target in candidate_set:
                return RoutingDecision(
                    slug=target,
                    via=RoutingVia.EXPLICIT,
                    reason='caller supplied explicit_target',
                )

        if len(request.candidates) == 1:
            return RoutingDecision(
                slug=request.candidates[0].slug,
                via=RoutingVia.SINGLE_CANDIDATE,
                reason='only one candidate',
            )

        if request.parse_mentions:
            mentioned = parse_mentions(request.instruction, candidate_slugs)
            if mentioned:
                return RoutingDecision(
                    slug=mentioned[0],
                    via=RoutingVia.MENTION,
                    reason='matched @mention in instruction',
                )

        if request.match_by_name:
            named = match_by_name(request.instruction, request.candidates)
            if named:
                return RoutingDecision(
                    slug=named,
                    via=RoutingVia.NAME_MATCH,
                    reason='matched candidate name in instruction',
                )

        if not request.candidates:
            return RoutingDecision.unroutable('no candidates')

        return self._route_via_llm(request)

    def _route_via_llm(self, request: RoutingRequest) -> RoutingDecision:
        ordered = list(request.candidates)
        self._rng.shuffle(ordered)
        valid_slugs = [c.slug for c in ordered] + list(request.special_exits)
        prompt = _build_prompt(request, ordered)

        try:
            decision = self._provider.decide(
                prompt=prompt,
                valid_slugs=valid_slugs,
                usage_scope=request.scope,
                usage_kind=self._usage_kind,
            )
        except QuotaExceeded:
            # Distinct from a provider fault: nothing is broken, the
            # org is out of credit. Saying 'provider error' here sends
            # somebody looking at the wrong thing.
            logger.info('AgentRouter: no credit to route this turn')
            return RoutingDecision.unroutable('insufficient credit')
        except Exception:  # noqa: BLE001
            logger.warning('AgentRouter provider call failed', exc_info=True)
            return RoutingDecision.unroutable('provider error')

        chosen = _validate(decision.slug, valid_slugs)
        if chosen is None:
            return RoutingDecision.unroutable('llm returned invalid slug')

        special = {s.lower() for s in request.special_exits}
        via = RoutingVia.SPECIAL_EXIT if chosen in special else RoutingVia.LLM
        logger.info(
            'agent router decision: slug=%s via=%s confidence=%.2f reason=%r '
            'candidates=%s',
            chosen, via.value, decision.confidence, decision.reason,
            [c.slug for c in request.candidates],
        )
        return RoutingDecision(
            slug=chosen,
            via=via,
            confidence=decision.confidence,
            reason=decision.reason,
        )


def _build_prompt(request: RoutingRequest, candidates: list) -> str:
    roster = '\n'.join(_render_candidate(c) for c in candidates)
    context_line = (request.context or '').strip() or '(none)'
    exits_section = ''
    if request.special_exits:
        exits_section = (
            '\n\nSpecial choices (use only when no specialist fits):\n'
            + '\n'.join(f'- {s}' for s in request.special_exits)
        )
    return (
        'Pick which team member should respond. Match by specialty fit — '
        'not by seniority or generality. Prefer the most specific role '
        'when its specialty covers the request.\n\n'
        f'Context: {context_line}\n\n'
        'Team members:\n'
        f'{roster}'
        f'{exits_section}\n\n'
        'Request:\n'
        f'"""\n{request.instruction}\n"""\n\n'
        'Call the `pick_responder` tool with your decision.'
    )


def _render_candidate(c) -> str:
    """One line per candidate: slug, display name, role, and a short
    intro if the persona ships one. The LLM gets enough signal to
    match user intent against a real person, not just a slug."""
    head = f'- {c.slug} ({c.name}) — {c.role}'
    intro = (c.intro or '').strip()
    if not intro:
        return head
    # Collapse intro to one line so the roster stays scannable.
    intro = ' '.join(intro.split())
    return f'{head}. {intro}'


def _validate(raw: str, valid_slugs: list[str]) -> str | None:
    cleaned = (raw or '').strip().lower()
    allowed = {s.lower() for s in valid_slugs}
    return cleaned if cleaned in allowed else None
