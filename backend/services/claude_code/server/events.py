"""One event per thing the agent does, translated out of the SDK.

The SDK yields its own message classes. This turns each into a small
flat record so nothing downstream has to know what an
`AssistantMessage` is — the sink is the log today and the HTTP
response later, and neither should be coupled to a vendor type.

Read defensively throughout: these classes belong to the SDK and a
field this service does not control must not crash a run.
"""
from __future__ import annotations

from typing import Any, Iterator

from services.claude_code.server.config import config
from services.claude_code.server.provider_error import ProviderError

#: A finished block of assistant prose.
TEXT = 'text'
#: A fragment of one, as it is produced.
TEXT_DELTA = 'text_delta'
THINKING = 'thinking'
#: The agent reaching for a tool, and what came back. Both carry the
#: call's `id`, so a result can be put beside the call that asked for it.
TOOL = 'tool'
TOOL_RESULT = 'tool_result'
#: A running command's output so far, as it is written.
TOOL_OUTPUT = 'tool_output'
#: The CLI's own lifecycle chatter — session start, "requesting".
STATUS = 'status'
#: Terminal. Carries the final answer and what the run cost.
RESULT = 'result'
#: First on a run that can be written to: the session to write to.
SESSION = 'session'
#: What the run has consumed so far, per model. Sent whenever it moves,
#: so a run that never reaches its result can still be billed. In a
#: persistent session, the reply's so far.
USAGE = 'usage'
#: A persistent session: a reply has begun.
WORKING = 'working'
#: A persistent session: a reply has ended. Carries what that reply cost,
#: which is billed on it, and what it said last.
REPLY_END = 'reply_end'
#: A persistent session: waiting for the next message.
READY = 'ready'
#: A persistent session, while it waits: says it is still there, so the
#: caller can pass on what has been written to it in the meantime.
HEARTBEAT = 'heartbeat'
#: A call that waited on the developer, settled: its `id` (the call's), and a question's `answers` and `annotations`, a
#: plan's `approved` or `note`, or `skipped`.
ANSWERED = 'answered'
#: The reply started planning (`on`), or stopped: the plan was approved, or the reply ended.
PLANNING = 'planning'
#: A persistent session, after a reply: what the developer might send next (`text`), as Claude Code predicts it.
SUGGESTION = 'suggestion'


class AgentEvent:
    __slots__ = ('kind', 'detail')

    def __init__(self, kind: str, **detail: Any) -> None:
        self.kind = kind
        self.detail = detail

    def as_dict(self) -> dict[str, Any]:
        return {'kind': self.kind, **self.detail}

    @staticmethod
    def is_result(message: Any) -> bool:
        """Whether an SDK message is a reply's result, its last."""
        return type(message).__name__ == 'ResultMessage'

    @classmethod
    def of(cls, message: Any) -> Iterator['AgentEvent']:
        """Every event one SDK message carries — none, or several."""
        name = type(message).__name__
        if name == 'StreamEvent':
            yield from cls._from_stream(getattr(message, 'event', None))
        elif name == 'SystemMessage':
            yield from cls._from_system(message)
        elif cls.is_result(message):
            yield cls._from_result(message)
        else:
            # What the CLI writes on the user's side, a skill's instructions
            # among it, is never the agent speaking: only its tool results count.
            yield from cls._from_blocks(getattr(message, 'content', None), speaks=name != 'UserMessage')

    @classmethod
    def _from_stream(cls, event: Any) -> Iterator['AgentEvent']:
        """Raw provider deltas, forwarded only where they carry text.

        The other frames — block start/stop, message start/stop — say
        nothing the completed `AssistantMessage` won't say better."""
        if not isinstance(event, dict):
            return
        if event.get('type') != 'content_block_delta':
            return
        delta = event.get('delta')
        if not isinstance(delta, dict):
            return
        text = delta.get('text')
        if isinstance(text, str) and text:
            yield cls(TEXT_DELTA, text=text, index=event.get('index'))

    @classmethod
    def _from_system(cls, message: Any) -> Iterator['AgentEvent']:
        subtype = getattr(message, 'subtype', None)
        if subtype in config.IGNORED_STATUS:
            return
        data = getattr(message, 'data', None)
        yield cls(
            STATUS,
            subtype=subtype,
            state=data.get('status') if isinstance(data, dict) else None,
        )

    @classmethod
    def _from_result(cls, message: Any) -> 'AgentEvent':
        text = getattr(message, 'result', None)
        return cls(
            RESULT,
            text=ProviderError.for_person(text) if isinstance(text, str) else None,
            #: The provider refused the reply, in a way trying again may get past.
            refused=isinstance(text, str) and ProviderError.passes(text),
            structured=getattr(message, 'structured_output', None),
            failed=bool(getattr(message, 'is_error', False)),
            turns=getattr(message, 'num_turns', None),
            duration_ms=getattr(message, 'duration_ms', None),
            cost_usd=getattr(message, 'total_cost_usd', None),
            usage=cls._usage(message),
        )

    @classmethod
    def _usage(cls, message: Any) -> list[dict[str, Any]]:
        """What the run consumed, per model that did any of it.

        A run is not one model: the main one reads the change and
        cheaper ones answer subagent calls, at different rates, so a
        single total paired with a single name is billed wrong
        whichever name is picked.
        """
        per_model = getattr(message, 'model_usage', None)
        if isinstance(per_model, dict) and per_model:
            return [
                entry for name, raw in per_model.items()
                if (entry := cls._model_entry(name, raw))
            ]
        # No breakdown — attribute the total to the model this service
        # asked for. Some of it may really be the subagent tier, so
        # this can charge those tokens at the dearer rate; an entry
        # with no model cannot be priced at all, and runs went out
        # metered and free that way.
        total = getattr(message, 'usage', None)
        if not isinstance(total, dict) or not total:
            return []
        return [{'model': config.MODEL, **cls._counts(total)}]

    @classmethod
    def _model_entry(cls, name: Any, raw: Any) -> dict[str, Any] | None:
        """One model's share of a run."""
        if not isinstance(raw, dict):
            return None
        flat = cls._flattened(raw)
        # `canonicalModel` is the id the vendor bills under; the key
        # it is filed against can be an alias.
        model = flat.get('canonicalmodel') or name
        if not isinstance(model, str) or not model:
            return None
        return {
            'model': model,
            **cls._counts(raw),
            'cost_usd': flat.get('costusd'),
        }

    #: The counts we bill on, named as our ledger names them.
    _COUNTS = (
        'input_tokens',
        'output_tokens',
        'cached_input_tokens',
        'cache_creation_input_tokens',
    )

    #: The one field where the payload uses a different *word* rather
    #: than a different style: the API reports the cache being read,
    #: our ledger records the input as cached.
    _ALIASES = {'cached_input_tokens': 'cacheReadInputTokens'}

    @classmethod
    def _counts(cls, raw: dict) -> dict[str, int]:
        """Every count we bill on, whatever the payload calls it.

        Style is normalised rather than enumerated. The two sources
        disagree on it — `ModelUsage` is a TypedDict spelling its keys
        in camelCase, `ResultMessage.usage` is an untyped dict
        mirroring whatever the CLI emits — and listing both spellings
        of every field was a table that had to grow correctly each
        time a field was added.

        It matters more than it looks: a name the payload does not use
        reads as zero rather than raising, so getting one wrong
        produces a run that appears free. That has happened twice, and
        both times it was found from a billing figure rather than an
        error.
        """
        flat = cls._flattened(raw)
        return {
            name: cls._count(flat, name, cls._ALIASES.get(name, ''))
            for name in cls._COUNTS
        }

    @staticmethod
    def _flattened(raw: dict) -> dict[str, Any]:
        """The payload keyed by name alone — case and underscores
        dropped, so `inputTokens` and `input_tokens` are one key."""
        return {
            key.replace('_', '').lower(): value
            for key, value in raw.items() if isinstance(key, str)
        }

    @staticmethod
    def _count(flat: dict, *names: str) -> int:
        for name in names:
            value = flat.get(name.replace('_', '').lower())
            if isinstance(value, int) and value >= 0:
                return value
        return 0

    @staticmethod
    def _cards(block: Any, payload: Any) -> dict[str, Any]:
        """The tool call whole, for a tool the developer sees as a card: `ask` for a question, `plan` for a plan to
        approve, `permit` for a command
        to allow on the server, `preview` for a step of getting the work showing in Previews, with the tool named, and
        `artifact` for an artifact written or changed, `security` for findings muted or given a fix ticket, `app` for
        a Studio app made or its tab opened, `flow` for a ticket's intent or spec written or the ticket moved, `testing`
        for test cases written, the preview tried or a case marked, `github` for the card to reconnect GitHub, and `task`
        for a change to the agent's task list."""
        from services.claude_code.server.card_tools import ASK_TOOL, GITHUB_RECONNECT_TOOL, PLAN_TOOL, RUN_ON_SERVER_TOOL, TASK_TOOLS, app_tool_of, artifact_tool_of, flow_tool_of, preview_tool_of, security_tool_of, testing_tool_of
        from services.claude_code.server.testing_card import TestingCard

        name = getattr(block, 'name', None) or ''
        if not isinstance(payload, dict):
            return {}
        if name in TASK_TOOLS:
            # What the call changes of the agent's task list; `TaskBoard` keeps the whole list from these.
            fields = {'task_id': 'taskId', 'subject': 'subject', 'active_form': 'activeForm', 'status': 'status'}
            return {'task': {'tool': name, **{ours: str(payload.get(its) or '') for ours, its in fields.items()}}}
        if name == ASK_TOOL:
            return {'ask': payload}
        if name == PLAN_TOOL:
            return {'plan': payload}
        if name.endswith(f'__{RUN_ON_SERVER_TOOL}'):
            return {'permit': payload}
        if name.endswith(f'__{GITHUB_RECONNECT_TOOL}'):
            return {'github': {'tool': GITHUB_RECONNECT_TOOL}}
        written = artifact_tool_of(name)
        if written:
            # Which artifact, never its body: the card reads the artifact itself.
            return {'artefact': {'tool': written, 'title': payload.get('title') or '', 'document_id': payload.get('document_id') or ''}}
        app = app_tool_of(name)
        if app:
            return {'app': {'tool': app, 'id': str(payload.get('id') or ''), 'name': str(payload.get('name') or '')}}
        acted = security_tool_of(name)
        if acted:
            # Which findings, never the note on why they were muted.
            return {'security': {'tool': acted, 'finding_ids': [str(each) for each in payload.get('finding_ids') or []]}}
        flow = flow_tool_of(name)
        if flow:
            # Which ticket and what of it, never the text written: the card reads the ticket's drafts itself.
            fields = ('task_id', 'part', 'status')
            return {'flow': {'tool': flow, **{field: str(payload.get(field) or '') for field in fields}}}
        testing = testing_tool_of(name)
        if testing:
            return {'testing': TestingCard.of(testing, payload)}
        tool = preview_tool_of(name)
        return {'preview': {**payload, 'tool': tool}} if tool else {}

    @classmethod
    def _from_blocks(cls, blocks: Any, speaks: bool = True) -> Iterator['AgentEvent']:
        if isinstance(blocks, str):
            return
        for block in blocks or []:
            name = type(block).__name__
            if name == 'ToolUseBlock':
                payload = getattr(block, 'input', None)
                yield cls(
                    TOOL,
                    id=getattr(block, 'id', None) or '',
                    name=getattr(block, 'name', None) or '?',
                    summary=cls._summarise(payload),
                    subject=cls._subject(payload),
                    # Whole, where the summary may cut it: what an edit
                    # changed is read back from this.
                    path=cls._path(payload),
                    **cls._cards(block, payload),
                )
            elif name == 'ToolResultBlock':
                output = cls._text(getattr(block, 'content', None))
                yield cls(
                    TOOL_RESULT,
                    id=getattr(block, 'tool_use_id', None) or '',
                    failed=bool(getattr(block, 'is_error', False)),
                    size=len(output),
                    # Only a command's is passed on: `CommandOutputs` drops
                    # it from every other result before any sink sees it.
                    output=output,
                )
            elif not speaks:
                continue
            elif name == 'ThinkingBlock':
                thinking = getattr(block, 'thinking', None)
                if isinstance(thinking, str) and thinking.strip():
                    yield cls(THINKING, text=thinking)
            else:
                text = getattr(block, 'text', None)
                if isinstance(text, str) and text.strip():
                    yield cls(TEXT, text=ProviderError.for_person(text))

    @staticmethod
    def _summarise(payload: Any) -> str:
        """A tool call's arguments, short enough to log."""
        if not isinstance(payload, dict):
            return ''
        parts = []
        for key, value in payload.items():
            rendered = str(value).replace('\n', ' ')
            # A path cut short loses the file's name, which is the one
            # part of it anybody reads.
            if key not in config.WHOLE_VALUE_KEYS and len(rendered) > config.TOOL_VALUE_CHARS:
                rendered = rendered[:config.TOOL_VALUE_CHARS] + '…'
            parts.append(f'{key}={rendered}')
        summary = ', '.join(parts)
        if len(summary) > config.TOOL_SUMMARY_CHARS:
            summary = summary[:config.TOOL_SUMMARY_CHARS] + '…'
        return summary

    @staticmethod
    def _subject(payload: Any) -> str:
        """What a call is about, as its first worded argument gives it: a repository, a query, an issue's id. Read
        off the arguments themselves, so a reader never has to parse it back out of the summary."""
        if not isinstance(payload, dict):
            return ''
        value = next((each for each in payload.values() if isinstance(each, str) and each.strip()), '')
        value = ' '.join(value.split())
        return value[:config.TOOL_VALUE_CHARS] + '…' if len(value) > config.TOOL_VALUE_CHARS else value

    @staticmethod
    def _path(payload: Any) -> str:
        """The file a tool call is about, when it names one."""
        if not isinstance(payload, dict):
            return ''
        path = payload.get('file_path') or payload.get('notebook_path') or ''
        return path if isinstance(path, str) else ''

    @staticmethod
    def _text(content: Any) -> str:
        """What a tool returned, as text."""
        if isinstance(content, str):
            return content
        if isinstance(content, list):
            return ''.join(
                str(part.get('text', ''))
                for part in content
                if isinstance(part, dict)
            )
        return ''
