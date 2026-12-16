"""Per-action credit costs — see spec §2.3.

`CREDIT_COSTS` is the canonical fixed-cost schedule. Variable-cost
actions (code-review digests, scoped to PR size) carry separate
`*_max` ceilings; the actual credits charged per call are computed
upstream from the agent's pre-call estimate.

Voice is metered per minute (rounded up to the minute by the realtime
consumer) at `VOICE_CREDITS_PER_MINUTE` — the single source of truth in
`utils.pricing`, shared with the model
catalog so a voice price change is one edit. Only the real conversation
span (first turn → last turn) is billed.
"""

from __future__ import annotations

from enum import StrEnum

from utils.pricing import (
    CHAT_ROUTINE_CREDITS,
    CHAT_WITH_TOOLS_CREDITS,
    DOC_EMBEDDING_PER_10KB_CREDITS,
    GROWTH_REVIEW_DOC_CREDITS,
    PROJECT_PLANNING_CREDITS,
    RAG_QUERY_CREDITS,
    SPRINT_PLAN_CREDITS,
    SPRINT_RETRO_DOC_CREDITS,
    VOICE_CREDITS_PER_MINUTE,
)


class CreditAction(StrEnum):
    CHAT_ROUTINE = 'chat_routine'
    CHAT_WITH_TOOLS = 'chat_with_tools'
    VOICE_PER_MINUTE = 'voice_per_minute'
    PROJECT_PLANNING = 'project_planning'
    SPRINT_PLAN = 'sprint_plan'
    GROWTH_REVIEW_DOC = 'growth_review_doc'
    SPRINT_RETRO_DOC = 'sprint_retro_doc'
    DOC_EMBEDDING_PER_10KB = 'doc_embedding_per_10kb'
    RAG_QUERY = 'rag_query'


CREDIT_COSTS: dict[CreditAction, int] = {
    CreditAction.CHAT_ROUTINE: CHAT_ROUTINE_CREDITS,
    CreditAction.CHAT_WITH_TOOLS: CHAT_WITH_TOOLS_CREDITS,
    CreditAction.VOICE_PER_MINUTE: VOICE_CREDITS_PER_MINUTE,
    CreditAction.PROJECT_PLANNING: PROJECT_PLANNING_CREDITS,
    CreditAction.SPRINT_PLAN: SPRINT_PLAN_CREDITS,
    CreditAction.GROWTH_REVIEW_DOC: GROWTH_REVIEW_DOC_CREDITS,
    CreditAction.SPRINT_RETRO_DOC: SPRINT_RETRO_DOC_CREDITS,
    CreditAction.DOC_EMBEDDING_PER_10KB: DOC_EMBEDDING_PER_10KB_CREDITS,
    CreditAction.RAG_QUERY: RAG_QUERY_CREDITS,
}


# Variable-cost actions — agent estimates per-call inside these bounds.
CODE_REVIEW_DIGEST_ON_DEMAND_MIN = 15
CODE_REVIEW_DIGEST_ON_DEMAND_MAX = 30
CODE_REVIEW_DIGEST_PROACTIVE_SCAN_MIN = 5
CODE_REVIEW_DIGEST_PROACTIVE_SCAN_MAX = 10
CODE_REVIEW_DIGEST_DEEP_MIN = 15
CODE_REVIEW_DIGEST_DEEP_MAX = 30


def credits_for(action: CreditAction) -> int:
    return CREDIT_COSTS[action]
