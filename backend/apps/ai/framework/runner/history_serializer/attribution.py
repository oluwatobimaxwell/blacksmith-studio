"""`AuthorAttributor` — prefixes a multi-participant turn with who said
it, so a group conversation reads as distinct speakers instead of one
blurred voice.

Without this, a channel with Tobi, Oluwatobi, and Naledi all posting
reads as one anonymous "user" to the model, which conflates them and
mis-resolves `"me"` on tool calls made from anyone's turn.

Scoped to one viewer run: the viewer's own prior assistant turns
already arrive tagged `role: 'assistant'`, so the model knows those are
its own voice and they get no prefix — only turns being shown to the
viewer as external context are labelled.
"""

from __future__ import annotations

from typing import TYPE_CHECKING, Any

from apps.ai.models import MessageRole
from apps.ai.framework.runner.history_serializer.block_sanitizer import BlockSanitizer
from apps.ai.framework.runner.history_serializer.persona_label import PersonaLabel

if TYPE_CHECKING:
    from apps.ai.models import AgentRun, Message


class AuthorAttributor:
    def __init__(self, viewer_run: 'AgentRun') -> None:
        self._viewer_run = viewer_run

    def attribute(
        self, message: 'Message', content: list[dict[str, Any]],
    ) -> list[dict[str, Any]]:
        """Prefix the first text block with `[Author]: `.

        Skips messages that carry no textual content (pure tool_result
        turns, image-only attachments) — attribution would only add
        noise. `sender_user` → human name. `produced_by_run.agent_slug`
        → the other agent's persona name so a channel with Adaeze,
        Naledi and Lars also reads as distinct assistants when
        one agent surfaces another's turn."""
        label = self._label_for(message)
        if not label:
            return content
        # A prefix would push a `tool_result` off the front of its
        # message. These turns carry no human prose to attribute anyway.
        if BlockSanitizer.carries_tool_protocol(content):
            return content
        prefix = f'[{label}]: '
        out: list[dict[str, Any]] = []
        prefixed = False
        for block in content:
            if not prefixed and isinstance(block, dict) and block.get('type') == 'text':
                text = block.get('text', '') or ''
                out.append({**block, 'text': prefix + text})
                prefixed = True
            else:
                out.append(block)
        if not prefixed:
            # No text block to hang the prefix on — insert a standalone
            # attribution line so the identity still lands. Cheap; only
            # fires on attachment-only or non-text turns in group rooms.
            out = [{'type': 'text', 'text': f'[{label}]'}, *out]
        return out

    def _label_for(self, message: 'Message') -> str:
        # Viewer's own assistant turn — stays under `role: 'assistant'`
        # in the serialized output, so the model already knows it's
        # their voice; nothing to add.
        if (
            message.role == MessageRole.ASSISTANT
            and message.produced_by_run_id == self._viewer_run.id
        ):
            return ''
        if message.sender_user_id:
            user = message.sender_user
            first = (getattr(user, 'first_name', '') or '').strip()
            last = (getattr(user, 'last_name', '') or '').strip()
            display = f'{first} {last}'.strip() or (getattr(user, 'email', '') or '')
            if display:
                return f'{display} (user #{message.sender_user_id})'
            return f'user #{message.sender_user_id}'
        run = message.produced_by_run
        slug = (getattr(run, 'agent_slug', '') or '').strip() if run else ''
        if slug:
            return PersonaLabel.for_slug(slug)
        return ''
