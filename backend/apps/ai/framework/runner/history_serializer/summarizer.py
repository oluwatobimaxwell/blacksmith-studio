"""`CompactionSummarizer` — one focused call that turns a stretch of
transcript into the brief that replaces it.

Runs on the provider the turn is already holding, inside the same
`metered_turn`, so the fold is charged to the turn that triggered it
rather than appearing from nowhere on someone's bill. Recorded under
its own usage kind so the cost of compacting stays separable from the
cost of talking.

The prompt is written around one failure mode: a summary that reads
well and has quietly dropped the specifics. Names, ids, paths, numbers
and decisions are what the next fifty turns refer back to, and they
are exactly what a "concise summary" instruction discards first.

Anything short of a cleanly finished turn is thrown away. A brief is
written once and then stands in for those messages for the rest of the
conversation's life, so a truncated one — or one the model paused
partway through to run a web search — is worse than no brief at all.
Declining just means the full history is replayed for another turn and
the fold is retried.
"""

from __future__ import annotations

import logging
from typing import TYPE_CHECKING

from apps.ai.models import LLMUsageKind

if TYPE_CHECKING:
    from apps.ai.framework.models.providers.base import LLMProvider
    from apps.ai.framework.models.usage_scope import UsageScope

logger = logging.getLogger(__name__)


class CompactionSummarizer:
    #: Room for the brief itself — roughly 3,000 words. Enough to hold
    #: the specifics of a very long thread, small enough that replaying
    #: it every turn stays far cheaper than replaying what it replaced.
    MAX_SUMMARY_TOKENS: int = 4_000

    #: Every provider normalises its finish reason into this shape.
    #: `tool_use` and `pause_turn` mean the model went looking for
    #: something instead of writing; `max_tokens` means it was cut off
    #: mid-brief.
    CLEAN_STOP_REASONS = frozenset({'end_turn', 'stop_sequence', ''})

    SYSTEM_PROMPT = """\
You compact the older part of a long-running conversation so it can \
continue past the model's context window.

You are given the brief that already covers everything before this \
point (if there is one) and the verbatim transcript of the stretch \
being folded now. Produce a single replacement brief covering both. \
It is inserted into the conversation in place of that transcript and \
is all any participant will ever see of it again.

Write dense third-person notes under these headings, omitting any \
heading with nothing in it:

WHAT THIS THREAD IS ABOUT
DECISIONS AND CONCLUSIONS — what was settled, and by whom
COMMITMENTS — what someone said they would do, and who owns it
SPECIFICS — names, ids, file paths, endpoints, versions, numbers, \
links, exact wording that was agreed on
HOW THE PARTICIPANTS WANT TO WORK — stated preferences, corrections, \
standing instructions
STILL OPEN — questions asked and not answered, work started and not \
finished

Rules:
- Name people and agents explicitly. Never write "you", "the user" or \
"the assistant" — several different participants read this brief.
- Merge with the previous brief. Do not append to it, do not repeat \
it, and never drop something from it because this stretch didn't \
mention it again.
- Carry specifics across verbatim. A path, an id or an exact phrase is \
the whole reason the brief exists; a paraphrase of one is a loss.
- Record only what is in the transcript. Do not infer, resolve or tidy \
up what was left ambiguous.
- Drop greetings, acknowledgements, restatements and tool mechanics.
- No preamble, no closing remark. Start at the first heading.
"""

    def __init__(self, provider: 'LLMProvider') -> None:
        self._provider = provider

    def summarize(
        self,
        *,
        transcript: str,
        previous: str = '',
        topic: str = '',
        usage_scope: 'UsageScope | None' = None,
    ) -> str:
        """The replacement brief, or `''` when it could not be written.
        The caller must read an empty return as "no checkpoint" and
        carry on with the full history rather than fold to nothing."""
        if not transcript.strip():
            return ''
        try:
            response = self._provider.generate(
                system=self.SYSTEM_PROMPT,
                messages=[{
                    'role': 'user',
                    'content': [{
                        'type': 'text',
                        'text': self._prompt(transcript, previous, topic),
                    }],
                }],
                tools=[],
                max_tokens=self.MAX_SUMMARY_TOKENS,
                usage_scope=usage_scope,
                usage_kind=LLMUsageKind.HISTORY_COMPACTION,
            )
        except Exception:
            logger.exception('history compaction: summariser call failed')
            return ''
        if (response.stop_reason or '') not in self.CLEAN_STOP_REASONS:
            logger.warning(
                'history compaction: discarding a brief that stopped on '
                '%r rather than finishing', response.stop_reason,
            )
            return ''
        return self._text_of(response).strip()

    @staticmethod
    def _prompt(transcript: str, previous: str, topic: str) -> str:
        parts: list[str] = []
        if topic.strip():
            parts.append(f'THREAD TOPIC\n{topic.strip()}')
        parts.append(
            f'BRIEF SO FAR — everything before the transcript below\n'
            f'{previous.strip()}'
            if previous.strip()
            else 'BRIEF SO FAR\n(none — this is the first fold)'
        )
        parts.append(
            'TRANSCRIPT BEING FOLDED — oldest to newest\n' + transcript
        )
        parts.append(
            'Write the replacement brief covering the brief so far and '
            'this transcript together.'
        )
        return '\n\n'.join(parts)

    @staticmethod
    def _text_of(response) -> str:
        return ' '.join(
            (block.get('text') or '')
            for block in (response.content_blocks or [])
            if isinstance(block, dict) and block.get('type') == 'text'
        )
